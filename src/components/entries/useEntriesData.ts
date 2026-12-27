import { useCallback, useEffect, useRef, useState } from 'react';
import apiClient from '../../lib/client';
import { type Department, type Section, type Vehicle, type FuelType, type MonthlyLimit } from '../../types';
import { getErrorMessage } from '../../lib/errorMessage';
import { monthsInRange } from './format';
import { type EntryRow } from './types';
import { type useEntryFilters } from './useEntryFilters';

export function useEntriesData(filters: ReturnType<typeof useEntryFilters>) {
  const { filterDateFrom, filterDateTo, filterDept, filterVehicle } = filters;

  // Reference data
  const [departments, setDepartments] = useState<Department[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fuelTypes, setFuelTypes] = useState<FuelType[]>([]);
  const [enabledFuels, setEnabledFuels] = useState<Set<string>>(new Set());

  // Entries
  const [entries, setEntries] = useState<EntryRow[]>([]);
  const [limits, setLimits] = useState<MonthlyLimit[]>([]);
  const [loading, setLoading] = useState(true);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  const [entriesError, setEntriesError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Faqat oxirgi soʻrov javobi qabul qilinadi.
  const latestLoad = useRef(0);

  // --------------------------------------------------------
  // Load reference data once
  // --------------------------------------------------------
  useEffect(() => {
    let active = true;
    setReferenceError(null);
    (async () => {
      const [deptsRes, secsRes, vehsRes, fuelsRes, matrixRes] = await Promise.all([
        apiClient.get('/master-data/departments'),
        apiClient.get('/master-data/sections'),
        apiClient.get('/master-data/vehicles'),
        apiClient.get('/master-data/fuel-types'),
        apiClient.get('/fuel-matrix'),
      ]);

      if (!active) return;
      setDepartments((deptsRes.data as Department[]) ?? []);
      setSections((secsRes.data as Section[]) ?? []);
      setVehicles((vehsRes.data as Vehicle[]) ?? []);
      setFuelTypes((fuelsRes.data as FuelType[]) ?? []);

      const matrix = (matrixRes.data as Array<{ department_id: string; fuel_type_id: string; is_active: boolean }>) ?? [];
      setEnabledFuels(
        new Set(matrix.filter((row) => row.is_active).map((row) => `${row.department_id}|${row.fuel_type_id}`)),
      );
    })().catch((error: unknown) => {
      if (active) setReferenceError(getErrorMessage(error, 'Ma’lumotnomalarni yuklab boʻlmadi'));
    });
    return () => { active = false; };
  }, [reloadKey]);

  // --------------------------------------------------------
  // Load entries for current filter
  // --------------------------------------------------------
  const loadEntries = useCallback(async () => {
    const sequence = ++latestLoad.current;
    setLoading(true);
    setEntriesError(null);
    try {
      const entriesRes = await apiClient.get('/entries/', {
        params: {
          date_from: filterDateFrom,
          date_to: filterDateTo,
          department_id: filterDept || undefined,
          vehicle_id: filterVehicle || undefined,
        },
      });
      const limitsResponses = await Promise.all(monthsInRange(filterDateFrom, filterDateTo).map((month) =>
        apiClient.get('/limits', { params: { ...month, department_id: filterDept || undefined } }),
      ));

      if (sequence !== latestLoad.current) return;
      setEntries((entriesRes.data as EntryRow[]) ?? []);
      setLimits(limitsResponses.flatMap((response) => (response.data as MonthlyLimit[]) ?? []));
    } catch (error: unknown) {
      if (sequence !== latestLoad.current) return;
      setEntriesError(getErrorMessage(error, 'Yozuvlarni yuklab boʻlmadi'));
    } finally {
      if (sequence === latestLoad.current) setLoading(false);
    }
  }, [filterDateFrom, filterDateTo, filterDept, filterVehicle]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  return {
    departments, sections, vehicles, fuelTypes, enabledFuels, entries, limits, loading,
    referenceError, entriesError, setReloadKey, loadEntries,
  };
}
