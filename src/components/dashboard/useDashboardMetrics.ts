import { useCallback, useMemo } from 'react';
import { type Section, type FuelType } from '../../types';
import { useI18n } from '../../lib/i18n';
import { LIMIT_WARN_PCT } from '../../lib/config';
import { FUEL_ORDER, type FuelCode } from './constants';
import { dateStr, daysInMonth, todayStr, safePct } from './format';
import { type Warning } from './types';
import { type useDashboardData } from './useDashboardData';

export function useDashboardMetrics(data: ReturnType<typeof useDashboardData>) {
  const { ln } = useI18n();
  const { dateFrom, dateTo, year, month, departments, sections, fuelTypes, limits, entries, enabledFuels } = data;

  // --------------------------------------------------------
  // Derived: date window
  // --------------------------------------------------------
  const isCurrentMonth = useMemo(() => {
    const now = new Date();
    return year === now.getFullYear() && month === now.getMonth();
  }, [year, month]);

  /** The inclusive cutoff for MTD aggregation. Current-month data includes today. */
  const mtdCutoff = useMemo(() => {
    if (isCurrentMonth) return todayStr();
    return dateStr(year, month, daysInMonth(year, month));
  }, [isCurrentMonth, year, month]);

  /** Number of selected calendar days in the date range. */
  const selectedDays = useMemo(() => {
    const start = new Date(dateFrom + 'T00:00:00');
    const end = new Date(dateTo + 'T00:00:00');
    if (end < start) return 0;
    return Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  }, [dateFrom, dateTo]);

  const dim = useMemo(() => daysInMonth(year, month), [year, month]);

  // --------------------------------------------------------
  // Derived: fuel type lookup (ordered DIESEL, PETROL, SPG)
  // --------------------------------------------------------
  const orderedFuels = useMemo(() => {
    const byCode: Record<string, FuelType> = {};
    for (const f of fuelTypes) byCode[f.code] = f;
    const result: FuelType[] = [];
    for (const code of FUEL_ORDER) {
      const ft = byCode[code];
      if (ft) result.push(ft);
    }
    // Include any fuel types not in FUEL_ORDER, appended after
    for (const f of fuelTypes) {
      if (!FUEL_ORDER.includes(f.code as FuelCode)) result.push(f);
    }
    return result;
  }, [fuelTypes]);

  // --------------------------------------------------------
  // Derived: departments (non-total) + sections grouped
  // --------------------------------------------------------
  const realDepartments = useMemo(() => departments.filter((d) => !d.is_total), [departments]);
  const sectionsByDepartment = useMemo(() => {
    const grouped: Record<string, Section[]> = {};
    for (const section of sections) (grouped[section.department_id] ??= []).push(section);
    return grouped;
  }, [sections]);

  const isFuelEnabled = useCallback(
    (deptId: string, fuelTypeId: string): boolean => enabledFuels.has(`${deptId}|${fuelTypeId}`),
    [enabledFuels],
  );

  /**
   * Boʻlim (section) boʻyicha yigʻib, sexning umumiy qiymatini beradi.
   *
   * "Sex / Yoqilgʻi turi" jadvalidagi mantiq bilan bir xil: agar sexda
   * boʻlimlar boʻlsa, har bir boʻlimning qiymatini yigʻib sexga chiqaradi;
   * boʻlim boʻlmasa, sexning oʻziga toʻgʻridan-toʻgʻri kiritilgan
   * qiymatni oladi. Bar chart, Fuel Summary, Daily Trend va Warnings —
   * barchasi shu funksiya orqali hisoblashi kerak, aks holda boʻlim
   * ichiga kiritilgan qiymatlar tashqarida qolib ketadi.
   */
  const rollupBySections = useCallback(
    (
      deptId: string,
      fuelTypeId: string,
      getter: (deptId: string, sectionId: string | null, fuelTypeId: string) => number,
    ): number => {
      const deptSections = sectionsByDepartment[deptId] ?? [];
      if (deptSections.length === 0) return getter(deptId, null, fuelTypeId);
      return deptSections.reduce((sum, section) => sum + getter(deptId, section.id, fuelTypeId), 0);
    },
    [sectionsByDepartment],
  );

  // --------------------------------------------------------
  // Derived: limit lookup keyed by `${deptId}|${sectionId ?? ''}|${fuelTypeId}`
  // --------------------------------------------------------
  const limitMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const l of limits) {
      const key = `${l.department_id}|${l.section_id ?? ''}|${l.fuel_type_id}`;
      m[key] = Number(l.limit_value) || 0;
    }
    return m;
  }, [limits]);

  const getLimit = useCallback(
    (deptId: string, sectionId: string | null, fuelTypeId: string): number =>
      limitMap[`${deptId}|${sectionId ?? ''}|${fuelTypeId}`] ?? 0,
    [limitMap],
  );

  // --------------------------------------------------------
  // Derived: consumption aggregates
  // --------------------------------------------------------
  /** Key: `${deptId}|${sectionId ?? ''}|${fuelTypeId}` -> consumption sum for a date range. */
  const consumptionByDay = useMemo(() => {
    // Map: key -> Map<dateStr, consumption>
    const m: Record<string, Record<string, number>> = {};
    for (const e of entries) {
      const key = `${e.department_id}|${e.section_id ?? ''}|${e.fuel_type_id}`;
      (m[key] ??= {})[e.entry_date] = (m[key]?.[e.entry_date] ?? 0) + (Number(e.consumption) || 0);
    }
    return m;
  }, [entries]);

  /** MTD consumption (up to and including mtdCutoff) for a key. */
  const getMtd = useCallback(
    (deptId: string, sectionId: string | null, fuelTypeId: string): number => {
      const dayMap = consumptionByDay[`${deptId}|${sectionId ?? ''}|${fuelTypeId}`];
      if (!dayMap) return 0;
      let sum = 0;
      for (const [d, v] of Object.entries(dayMap)) {
        if (d <= mtdCutoff) sum += v;
      }
      return sum;
    },
    [consumptionByDay, mtdCutoff],
  );

  // Fix 4: selectedLimit = (monthlyLimit / dim) * selectedDays
  const getSelectedLimit = useCallback(
    (deptId: string, sectionId: string | null, fuelTypeId: string): number =>
      (getLimit(deptId, sectionId, fuelTypeId) / dim) * selectedDays,
    [getLimit, dim, selectedDays],
  );

  // --------------------------------------------------------
  // Derived: bar chart data per fuel type — Limit vs Fact by department
  // --------------------------------------------------------
  const barDataByFuel = useMemo(() => {
    const map: Record<string, { name: string; limit: number; fact: number }[]> = {};
    for (const ft of orderedFuels) {
      map[ft.id] = realDepartments
        .filter((d) => isFuelEnabled(d.id, ft.id))
        .map((d) => {
          const lim = rollupBySections(d.id, ft.id, getSelectedLimit);
          const fact = rollupBySections(d.id, ft.id, getMtd);
          return { name: ln(d), limit: Math.round(lim), fact: Math.round(fact) };
        });
    }
    return map;
  }, [realDepartments, orderedFuels, getSelectedLimit, getMtd, ln, isFuelEnabled, rollupBySections]);

  // --------------------------------------------------------
  // Derived: fuel type summary — per fuel independent data (own scale)
  // --------------------------------------------------------
  const fuelSummary = useMemo(() => {
    return orderedFuels.map((ft) => {
      let lim = 0;
      let fact = 0;
      for (const d of realDepartments) {
        if (!isFuelEnabled(d.id, ft.id)) continue;
        lim += rollupBySections(d.id, ft.id, getSelectedLimit);
        fact += rollupBySections(d.id, ft.id, getMtd);
      }
      return { fuel: ft, lim, fact, pct: safePct(fact, lim) };
    }).filter((fs) => realDepartments.some((d) => isFuelEnabled(d.id, fs.fuel.id)));
  }, [orderedFuels, realDepartments, getSelectedLimit, getMtd, isFuelEnabled, rollupBySections]);

  // --------------------------------------------------------
  // Derived: daily trend data per fuel type — limit + fact for each day
  // --------------------------------------------------------
  const dailyByFuel = useMemo(() => {
    const map: Record<string, { day: string; limit: number; fact: number }[]> = {};
    const start = new Date(dateFrom + 'T00:00:00');
    const end = new Date(Math.min(new Date(dateTo + 'T00:00:00').getTime(), new Date(mtdCutoff + 'T00:00:00').getTime()));
    for (const ft of orderedFuels) {
      if (!realDepartments.some((d) => isFuelEnabled(d.id, ft.id))) continue;
      // Sum monthly limits across all enabled departments for this fuel
      let totalMonthlyLimit = 0;
      for (const d of realDepartments) {
        if (!isFuelEnabled(d.id, ft.id)) continue;
        totalMonthlyLimit += rollupBySections(d.id, ft.id, getLimit);
      }
      const dailyLimit = totalMonthlyLimit / dim;
      // Build day-by-day fact consumption for this fuel (only from enabled departments)
      const factByDay: Record<string, number> = {};
      for (const e of entries) {
        if (e.fuel_type_id !== ft.id) continue;
        if (!isFuelEnabled(e.department_id, e.fuel_type_id)) continue;
        if (e.entry_date <= mtdCutoff) {
          factByDay[e.entry_date] = (factByDay[e.entry_date] ?? 0) + (Number(e.consumption) || 0);
        }
      }
      const arr: { day: string; limit: number; fact: number }[] = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const ds = dateStr(d.getFullYear(), d.getMonth(), d.getDate());
        arr.push({ day: ds.slice(8), limit: Math.round(dailyLimit), fact: Math.round(factByDay[ds] ?? 0) });
      }
      map[ft.id] = arr;
    }
    return map;
  }, [orderedFuels, realDepartments, entries, getLimit, dim, mtdCutoff, dateFrom, dateTo, isFuelEnabled, rollupBySections]);

  const warnings = useMemo<Warning[]>(() => {
    const list: Warning[] = [];
    for (const d of realDepartments) {
      let lim = 0;
      let fact = 0;
      for (const ft of orderedFuels) {
        if (!isFuelEnabled(d.id, ft.id)) continue;
        lim += rollupBySections(d.id, ft.id, getSelectedLimit);
        fact += rollupBySections(d.id, ft.id, getMtd);
      }
      const pct = safePct(fact, lim);
      if (pct >= LIMIT_WARN_PCT) {
        list.push({ id: d.id, label: ln(d), pct, mtdFact: fact, mtdLimit: lim });
      }
    }
    return list.sort((a, b) => b.pct - a.pct);
  }, [realDepartments, orderedFuels, getSelectedLimit, getMtd, ln, isFuelEnabled, rollupBySections]);

  return {
    isFuelEnabled, realDepartments, orderedFuels, sectionsByDepartment,
    barDataByFuel, fuelSummary, dailyByFuel, warnings,
  };
}
