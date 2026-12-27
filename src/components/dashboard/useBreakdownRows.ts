import { useMemo } from 'react';
import { useI18n } from '../../lib/i18n';
import { type BreakdownRow } from './types';
import { type useDashboardData } from './useDashboardData';
import { type useDashboardMetrics } from './useDashboardMetrics';
import { usePeriodBlock } from './usePeriodBlock';

export function useBreakdownRows(
  data: ReturnType<typeof useDashboardData>,
  metrics: ReturnType<typeof useDashboardMetrics>,
) {
  const { t, ln } = useI18n();
  const {
    dailyDateFrom, dailyDateTo, block1Entries, block1Limits,
    periodDateFrom, periodDateTo, block2Entries, block2Limits,
  } = data;
  const { isFuelEnabled, realDepartments, orderedFuels, sectionsByDepartment } = metrics;

  const { valid: block1Valid, getLimit: getBlock1Limit, getFact: getBlock1Fact } =
    usePeriodBlock(dailyDateFrom, dailyDateTo, block1Limits, block1Entries); // "Kecha" guruhi
  const { valid: block2Valid, getLimit: getBlock2Limit, getFact: getBlock2Fact } =
    usePeriodBlock(periodDateFrom, periodDateTo, block2Limits, block2Entries); // "Oy boshidan" guruhi

  // --------------------------------------------------------
  // Derived: breakdown table rows — per fuel type per department/section
  // --------------------------------------------------------
  const breakdownRows = useMemo<BreakdownRow[]>(() => {
    const rows: BreakdownRow[] = [];
    const totalByFuel: Record<string, { b1Limit: number; b1Fact: number; b2Limit: number; b2Fact: number }> = {};
    for (const ft of orderedFuels) {
      totalByFuel[ft.id] = { b1Limit: 0, b1Fact: 0, b2Limit: 0, b2Fact: 0 };
    }

    for (const d of realDepartments) {
      const deptHasAnyFuel = orderedFuels.some((ft) => isFuelEnabled(d.id, ft.id));
      if (!deptHasAnyFuel) continue;

      rows.push({
        id: `dept-${d.id}`, label: ln(d), fuelCode: '', unit: '',
        type: 'dept-header',
        block1Limit: 0, block1Fact: 0, block2Limit: 0, block2Fact: 0,
      });

      for (const ft of orderedFuels) {
        if (!isFuelEnabled(d.id, ft.id)) continue;
        const deptSections = sectionsByDepartment[d.id] ?? [];
        const valuesFor = (sectionId: string | null) => ({
          b1Limit: block1Valid ? getBlock1Limit(d.id, sectionId, ft.id) : 0,
          b1Fact: block1Valid ? getBlock1Fact(d.id, sectionId, ft.id) : 0,
          b2Limit: block2Valid ? getBlock2Limit(d.id, sectionId, ft.id) : 0,
          b2Fact: block2Valid ? getBlock2Fact(d.id, sectionId, ft.id) : 0,
        });
        const departmentValues = deptSections.length
          ? deptSections.map((section) => valuesFor(section.id)).reduce(
              (total, value) => ({
                b1Limit: total.b1Limit + value.b1Limit,
                b1Fact: total.b1Fact + value.b1Fact,
                b2Limit: total.b2Limit + value.b2Limit,
                b2Fact: total.b2Fact + value.b2Fact,
              }),
              { b1Limit: 0, b1Fact: 0, b2Limit: 0, b2Fact: 0 },
            )
          : valuesFor(null);
        rows.push({
          id: `dept-${d.id}-${ft.id}`, label: ln(ft), fuelCode: ft.code, unit: ft.unit,
          type: 'dept-data',
          block1Limit: departmentValues.b1Limit, block1Fact: departmentValues.b1Fact,
          block2Limit: departmentValues.b2Limit, block2Fact: departmentValues.b2Fact,
        });
        totalByFuel[ft.id].b1Limit += departmentValues.b1Limit;
        totalByFuel[ft.id].b1Fact += departmentValues.b1Fact;
        totalByFuel[ft.id].b2Limit += departmentValues.b2Limit;
        totalByFuel[ft.id].b2Fact += departmentValues.b2Fact;
        for (const section of deptSections) {
          const values = valuesFor(section.id);
          rows.push({
            id: `section-${section.id}-${ft.id}`, label: `${ln(section)} — ${ln(ft)}`,
            fuelCode: ft.code, unit: ft.unit, type: 'section-data',
            block1Limit: values.b1Limit, block1Fact: values.b1Fact,
            block2Limit: values.b2Limit, block2Fact: values.b2Fact,
          });
        }
      }
    }

    for (const ft of orderedFuels) {
      if (!realDepartments.some((d) => isFuelEnabled(d.id, ft.id))) continue;
      const tot = totalByFuel[ft.id];
      rows.push({
        id: `total-${ft.id}`, label: `${ln(ft)} (${t('total')})`, fuelCode: ft.code, unit: ft.unit,
        type: 'total',
        block1Limit: tot.b1Limit, block1Fact: tot.b1Fact, block2Limit: tot.b2Limit, block2Fact: tot.b2Fact,
      });
    }

    return rows;
  }, [realDepartments, orderedFuels, sectionsByDepartment, getBlock1Limit, getBlock1Fact, getBlock2Limit, getBlock2Fact, block1Valid, block2Valid, ln, t, isFuelEnabled]);

  return { breakdownRows, block1Valid, block2Valid };
}
