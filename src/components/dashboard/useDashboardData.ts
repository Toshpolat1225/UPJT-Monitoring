import { useCallback, useEffect, useMemo, useState } from 'react';
import apiClient from '../../lib/client';
import { getErrorMessage } from '../../lib/errorMessage';
import { type Department, type Section, type FuelType, type MonthlyLimit, type DailyEntry } from '../../types';
import { dateStr, daysInMonth, currentMonthEndStr } from './format';

export function useDashboardData() {
  // --------------------------------------------------------
  // State
  // --------------------------------------------------------
  const now = new Date();
  const [dateFrom, setDateFrom] = useState<string>(() => {
    const d = new Date(now.getFullYear(), now.getMonth(), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [dateTo, setDateTo] = useState<string>(() => {
    const d = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });

  // Derive year/month from dateTo for monthly limits lookup
  const year = useMemo(() => new Date(dateTo + 'T00:00:00').getFullYear(), [dateTo]);
  const month = useMemo(() => new Date(dateTo + 'T00:00:00').getMonth(), [dateTo]);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [fuelTypes, setFuelTypes] = useState<FuelType[]>([]);
  const [limits, setLimits] = useState<MonthlyLimit[]>([]);
  const [entries, setEntries] = useState<DailyEntry[]>([]);

  // Block 1 ("Kecha" group) state
  const [dailyDateFrom, setDailyDateFrom] = useState<string>(() => {
    const now = new Date();
    return dateStr(now.getFullYear(), now.getMonth(), 1);
  });
  const [dailyDateTo, setDailyDateTo] = useState<string>(() => currentMonthEndStr());
  const [block1Entries, setBlock1Entries] = useState<DailyEntry[]>([]);
  const [block1Limits, setBlock1Limits] = useState<MonthlyLimit[]>([]);

  // Block 2 ("Oy boshidan" group) state
  const [periodDateFrom, setPeriodDateFrom] = useState<string>(() => {
    const now = new Date();
    return dateStr(now.getFullYear(), now.getMonth(), 1);
  });
  const [periodDateTo, setPeriodDateTo] = useState<string>(() => {
    const now = new Date();
    return dateStr(now.getFullYear(), now.getMonth(), daysInMonth(now.getFullYear(), now.getMonth()));
  });
  const [block2Entries, setBlock2Entries] = useState<DailyEntry[]>([]);
  const [block2Limits, setBlock2Limits] = useState<MonthlyLimit[]>([]);
  const [enabledFuels, setEnabledFuels] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const fail = useCallback((error: unknown) => {
    setLoadError(getErrorMessage(error, 'Ma’lumotni yuklab boʻlmadi'));
  }, []);

  // --------------------------------------------------------
  // Load reference data once
  // --------------------------------------------------------
  useEffect(() => {
    let active = true;
    (async () => {
      const [deptsRes, secsRes, fuelsRes, matrixRes] = await Promise.all([
        apiClient.get('/master-data/departments'),
        apiClient.get('/master-data/sections'),
        apiClient.get('/master-data/fuel-types'),
        apiClient.get('/fuel-matrix'),
      ]);

      if (!active) return;
      const depts = (deptsRes.data as Department[]) ?? [];
      const secs = (secsRes.data as Section[]) ?? [];
      const fuels = (fuelsRes.data as FuelType[]) ?? [];
      const matrix = (matrixRes.data as Array<{ department_id: string; fuel_type_id: string; is_active: boolean }>) ?? [];

      setDepartments(depts);
      setSections(secs);
      setFuelTypes(fuels);
      setEnabledFuels(
        new Set(matrix.filter((row) => row.is_active).map((row) => `${row.department_id}|${row.fuel_type_id}`)),
      );
    })().catch((error: unknown) => { if (active) fail(error); });
    return () => { active = false; };
  }, [reloadKey, fail]);

  // --------------------------------------------------------
  // Load limits + entries (depends on year/month + refreshTrigger)
  // --------------------------------------------------------
  useEffect(() => {
    // Sana oʻzgarsa, kechikib kelgan eski javob e'tiborsiz qoldiriladi.
    let active = true;
    setLoading(true);
    Promise.all([
      apiClient.get('/limits', { params: { year, month: month + 1 } }),
      apiClient.get('/entries/', { params: { date_from: dateFrom, date_to: dateTo } }),
    ])
      .then(([limitsRes, entriesRes]) => {
        if (!active) return;
        setLimits((limitsRes.data as MonthlyLimit[]) ?? []);
        setEntries((entriesRes.data as DailyEntry[]) ?? []);
      })
      .catch((error: unknown) => { if (active) fail(error); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [year, month, dateFrom, dateTo, reloadKey, fail]);

  // --------------------------------------------------------
  // Block 1 data loading ("Kecha" group — dailyDateFrom/dailyDateTo)
  // --------------------------------------------------------
  useEffect(() => {
    let active = true;
    const load = async () => {
      const fromY = parseInt(dailyDateFrom.slice(0, 4));
      const fromM = parseInt(dailyDateFrom.slice(5, 7));
      const [limitsRes, entriesRes] = await Promise.all([
        apiClient.get('/limits', {
          params: { year: fromY, month: fromM },
        }),
        apiClient.get('/entries/', {
          params: {
            date_from: dailyDateFrom,
            date_to: dailyDateTo,
          },
        }),
      ]);

      if (!active) return;
      setBlock1Limits((limitsRes.data as MonthlyLimit[]) ?? []);
      setBlock1Entries((entriesRes.data as DailyEntry[]) ?? []);
    };
    if (dailyDateTo >= dailyDateFrom) load().catch((error: unknown) => { if (active) fail(error); });
    else setBlock1Entries([]);
    return () => { active = false; };
  }, [dailyDateFrom, dailyDateTo, reloadKey, fail]);

  // --------------------------------------------------------
  // Block 2 data loading ("Oy boshidan" group — periodDateFrom/periodDateTo)
  // --------------------------------------------------------
  useEffect(() => {
    let active = true;
    const load = async () => {
      const fromY = parseInt(periodDateFrom.slice(0, 4));
      const fromM = parseInt(periodDateFrom.slice(5, 7));
      const [limitsRes, entriesRes] = await Promise.all([
        apiClient.get('/limits', {
          params: { year: fromY, month: fromM },
        }),
        apiClient.get('/entries/', {
          params: {
            date_from: periodDateFrom,
            date_to: periodDateTo,
          },
        }),
      ]);

      if (!active) return;
      setBlock2Limits((limitsRes.data as MonthlyLimit[]) ?? []);
      setBlock2Entries((entriesRes.data as DailyEntry[]) ?? []);
    };
    if (periodDateTo >= periodDateFrom) load().catch((error: unknown) => { if (active) fail(error); });
    else setBlock2Entries([]);
    return () => { active = false; };
  }, [periodDateFrom, periodDateTo, reloadKey, fail]);

  return {
    dateFrom, setDateFrom, dateTo, setDateTo, year, month, departments, sections, fuelTypes, limits, entries,
    dailyDateFrom, setDailyDateFrom, dailyDateTo, setDailyDateTo, block1Entries, block1Limits,
    periodDateFrom, setPeriodDateFrom, periodDateTo, setPeriodDateTo, block2Entries, block2Limits,
    enabledFuels, loading, loadError, setLoadError, setReloadKey,
  };
}
