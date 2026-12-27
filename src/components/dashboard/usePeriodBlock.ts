import { useCallback, useMemo } from 'react';
import { type DailyEntry, type MonthlyLimit } from '../../types';
import { daysInMonth } from './format';

/** Bitta davr bloki: limit (kunlarga proratsiya qilingan) va haqiqiy sarf. */
export function usePeriodBlock(from: string, to: string, limits: MonthlyLimit[], entries: DailyEntry[]) {
  const valid = to >= from;
  const year = useMemo(() => parseInt(from.slice(0, 4)), [from]);
  const month = useMemo(() => parseInt(from.slice(5, 7)), [from]); // 1-based
  const dim = useMemo(() => daysInMonth(year, month - 1), [year, month]);
  const days = useMemo(() => {
    const start = new Date(from + 'T00:00:00');
    const end = new Date(to + 'T00:00:00');
    return Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  }, [from, to]);

  const limitMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const l of limits) {
      const key = `${l.department_id}|${l.section_id ?? ''}|${l.fuel_type_id}`;
      m[key] = Number(l.limit_value) || 0;
    }
    return m;
  }, [limits]);

  const consumption = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of entries) {
      const key = `${e.department_id}|${e.section_id ?? ''}|${e.fuel_type_id}`;
      m[key] = (m[key] ?? 0) + (Number(e.consumption) || 0);
    }
    return m;
  }, [entries]);

  const getLimit = useCallback(
    (deptId: string, sectionId: string | null, fuelTypeId: string): number =>
      (limitMap[`${deptId}|${sectionId ?? ''}|${fuelTypeId}`] ?? 0) / dim * days,
    [limitMap, dim, days],
  );

  const getFact = useCallback(
    (deptId: string, sectionId: string | null, fuelTypeId: string): number =>
      consumption[`${deptId}|${sectionId ?? ''}|${fuelTypeId}`] ?? 0,
    [consumption],
  );

  return { valid, getLimit, getFact };
}
