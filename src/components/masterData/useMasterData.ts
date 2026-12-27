import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import apiClient from '../../lib/client';
import {
  type Department,
  type Section,
  type Vehicle,
  type FuelType,
  type Company,
  type DepartmentFuelMatrix,
} from '../../types';
import { useI18n } from '../../lib/i18n';
import { getErrorMessage } from '../../lib/errorMessage';
import { type TabKey } from './types';

export function useMasterData(activeTab: TabKey) {
  const { t } = useI18n();

  // data
  const [departments, setDepartments] = useState<Department[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fuelTypes, setFuelTypes] = useState<FuelType[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [matrix, setMatrix] = useState<DepartmentFuelMatrix[]>([]);
  const [matrixSaving, setMatrixSaving] = useState<Record<string, boolean>>({});

  // loading / error per tab
  const [loading, setLoading] = useState<Record<TabKey, boolean>>({
    companies: false,
    departments: false,
    sections: false,
    vehicles: false,
    fuel_types: false,
    fuel_matrix: false,
  });
  const [error, setError] = useState<Record<TabKey, string | null>>({
    companies: null,
    departments: null,
    sections: null,
    vehicles: null,
    fuel_types: null,
    fuel_matrix: null,
  });

  /* ---------------- fetchers ---------------- */

  const fetchDepartments = useCallback(async () => {
    setLoading((s) => ({ ...s, departments: true }));
    setError((s) => ({ ...s, departments: null }));
    try {
      const { data } = await apiClient.get('/master-data/departments');
      setDepartments((data as Department[]) ?? []);
      } catch (e: unknown) {
        setError((s) => ({ ...s, departments: getErrorMessage(e, 'Sexlarni yuklab boʻlmadi') }));
    }
    setLoading((s) => ({ ...s, departments: false }));
  }, []);

  const fetchCompanies = useCallback(async () => {
    setLoading((s) => ({ ...s, companies: true }));
    setError((s) => ({ ...s, companies: null }));
    try {
      const { data } = await apiClient.get('/master-data/companies');
      setCompanies((data as Company[]) ?? []);
      } catch (e: unknown) {
        setError((s) => ({ ...s, companies: getErrorMessage(e, 'Korxonalarni yuklab boʻlmadi') }));
    }
    setLoading((s) => ({ ...s, companies: false }));
  }, []);

  const fetchSections = useCallback(async () => {
    setLoading((s) => ({ ...s, sections: true }));
    setError((s) => ({ ...s, sections: null }));
    try {
      const { data } = await apiClient.get('/master-data/sections');
      setSections((data as Section[]) ?? []);
      } catch (e: unknown) {
        setError((s) => ({ ...s, sections: getErrorMessage(e, 'Boʻlimlarni yuklab boʻlmadi') }));
    }
    setLoading((s) => ({ ...s, sections: false }));
  }, []);

  const fetchVehicles = useCallback(async () => {
    setLoading((s) => ({ ...s, vehicles: true }));
    setError((s) => ({ ...s, vehicles: null }));
    try {
      const { data } = await apiClient.get('/master-data/vehicles');
      setVehicles((data as Vehicle[]) ?? []);
      } catch (e: unknown) {
        setError((s) => ({ ...s, vehicles: getErrorMessage(e, 'Texnikalarni yuklab boʻlmadi') }));
    }
    setLoading((s) => ({ ...s, vehicles: false }));
  }, []);

  const fetchFuelTypes = useCallback(async () => {
    setLoading((s) => ({ ...s, fuel_types: true }));
    setError((s) => ({ ...s, fuel_types: null }));
    try {
      const { data } = await apiClient.get('/master-data/fuel-types');
      setFuelTypes((data as FuelType[]) ?? []);
      } catch (e: unknown) {
        setError((s) => ({ ...s, fuel_types: getErrorMessage(e, 'Yoqilgʻi turlarini yuklab boʻlmadi') }));
    }
    setLoading((s) => ({ ...s, fuel_types: false }));
  }, []);

  const fetchMatrix = useCallback(async () => {
    setLoading((s) => ({ ...s, fuel_matrix: true }));
    setError((s) => ({ ...s, fuel_matrix: null }));
    try {
      const { data } = await apiClient.get('/fuel-matrix');
      setMatrix(
        ((data as Array<DepartmentFuelMatrix & { is_active?: boolean }>) ?? []).map((row) => ({
          ...row,
          enabled: row.is_active ?? row.enabled ?? false,
        })),
      );
      } catch (e: unknown) {
        setError((s) => ({ ...s, fuel_matrix: getErrorMessage(e, 'Yoqilgʻi matritsasini yuklab boʻlmadi') }));
    }
    setLoading((s) => ({ ...s, fuel_matrix: false }));
  }, []);

  // initial load + reload lookups whenever departments/fuelTypes change
  useEffect(() => {
    void fetchDepartments();
    void fetchFuelTypes();
    void fetchCompanies();
  }, [fetchDepartments, fetchFuelTypes, fetchCompanies]);

  useEffect(() => {
    if (activeTab === 'fuel_matrix' && departments.length > 0 && fuelTypes.length > 0) {
      void fetchMatrix();
    }
  }, [activeTab, departments, fuelTypes, fetchMatrix]);

  useEffect(() => {
    if (activeTab === 'sections') void fetchSections();
  }, [activeTab, fetchSections]);

  useEffect(() => {
    if (activeTab === 'vehicles') void fetchVehicles();
  }, [activeTab, fetchVehicles]);

  /* ---------------- helpers ---------------- */

  const departmentName = useCallback(
    (id: string | null) => departments.find((d) => d.id === id) ?? null,
    [departments],
  );
  const fuelTypeName = useCallback(
    (id: string | null) => fuelTypes.find((f) => f.id === id) ?? null,
    [fuelTypes],
  );

  const refreshActive = useCallback(() => {
    switch (activeTab) {
      case 'companies':
        void fetchCompanies();
        break;
      case 'departments':
        void fetchDepartments();
        break;
      case 'sections':
        void fetchSections();
        break;
      case 'vehicles':
        void fetchVehicles();
        break;
      case 'fuel_types':
        void fetchFuelTypes();
        break;
      case 'fuel_matrix':
        void fetchMatrix();
        break;
    }
  }, [activeTab, fetchDepartments, fetchSections, fetchVehicles, fetchFuelTypes, fetchCompanies, fetchMatrix]);

  const toggleMatrixCell = useCallback(
    async (deptId: string, fuelId: string, currentEnabled: boolean) => {
      const existing = matrix.find((m) => m.department_id === deptId && m.fuel_type_id === fuelId);
      const cellKey = `${deptId}-${fuelId}`;
      setMatrixSaving((s) => ({ ...s, [cellKey]: true }));
      try {
        await apiClient.post('/fuel-matrix', {
          department_id: deptId,
          fuel_type_id: fuelId,
          is_active: !currentEnabled,
        });
        setMatrix((prev) =>
          prev.map((m) =>
            m.department_id === deptId && m.fuel_type_id === fuelId
              ? { ...m, enabled: !currentEnabled, is_active: !currentEnabled }
              : m,
          ),
        );
        if (!existing) {
            const nextRow = { ...(matrix.find((m) => m.department_id === deptId && m.fuel_type_id === fuelId) ?? {}), department_id: deptId, fuel_type_id: fuelId, enabled: !currentEnabled, is_active: !currentEnabled } as DepartmentFuelMatrix;
          setMatrix((prev) => (prev.some((m) => m.department_id === deptId && m.fuel_type_id === fuelId) ? prev : [...prev, nextRow]));
        }
        } catch (err: unknown) {
          toast.error(`${t('error')}: ${getErrorMessage(err, t('error'))}`);
      }
      setMatrixSaving((s) => {
        const next = { ...s };
        delete next[cellKey];
        return next;
      });
    },
    [matrix, t],
  );

  return {
    departments, sections, vehicles, fuelTypes, companies, matrix, matrixSaving, loading, error,
    departmentName, fuelTypeName, refreshActive, toggleMatrixCell,
  };
}
