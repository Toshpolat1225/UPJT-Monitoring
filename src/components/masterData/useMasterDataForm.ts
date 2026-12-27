import { useState } from 'react';
import { toast } from 'sonner';
import apiClient from '../../lib/client';
import { useI18n } from '../../lib/i18n';
import { getErrorMessage } from '../../lib/errorMessage';
import { type useMasterData } from './useMasterData';
import {
  type TabKey,
  type DepartmentForm,
  type CompanyForm,
  type SectionForm,
  type VehicleForm,
  type FuelTypeForm,
  EMPTY_DEPARTMENT_FORM,
  EMPTY_COMPANY_FORM,
  EMPTY_SECTION_FORM,
  EMPTY_VEHICLE_FORM,
  EMPTY_FUEL_TYPE_FORM,
} from './types';

export function useMasterDataForm(
  activeTab: TabKey,
  data: ReturnType<typeof useMasterData>,
  refreshActive: () => void,
) {
  const { t } = useI18n();
  const { companies, departments, sections, vehicles, fuelTypes } = data;

  // modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deptForm, setDeptForm] = useState<DepartmentForm>(EMPTY_DEPARTMENT_FORM);
  const [sectionForm, setSectionForm] = useState<SectionForm>(EMPTY_SECTION_FORM);
  const [vehicleForm, setVehicleForm] = useState<VehicleForm>(EMPTY_VEHICLE_FORM);
  const [fuelTypeForm, setFuelTypeForm] = useState<FuelTypeForm>(EMPTY_FUEL_TYPE_FORM);
  const [companyForm, setCompanyForm] = useState<CompanyForm>(EMPTY_COMPANY_FORM);

  // delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  /* ---------------- modal open/close ---------------- */

  const openCreate = () => {
    setEditingId(null);
    switch (activeTab) {
      case 'companies':
        setCompanyForm(EMPTY_COMPANY_FORM);
        break;
      case 'departments':
        setDeptForm({ ...EMPTY_DEPARTMENT_FORM, company_id: companies[0]?.id ?? '' });
        break;
      case 'sections':
        setSectionForm({ ...EMPTY_SECTION_FORM, department_id: departments[0]?.id ?? '' });
        break;
      case 'vehicles':
        setVehicleForm({
          ...EMPTY_VEHICLE_FORM,
          department_id: departments[0]?.id ?? '',
          fuel_type_id: fuelTypes[0]?.id ?? '',
        });
        break;
      case 'fuel_types':
        setFuelTypeForm(EMPTY_FUEL_TYPE_FORM);
        break;
    }
    setModalOpen(true);
  };

  const openEdit = (id: string) => {
    setEditingId(id);
    switch (activeTab) {
      case 'companies': {
        const c = companies.find((x) => x.id === id);
        if (c)
          setCompanyForm({
            short_name: c.short_name ?? '',
            full_name: c.full_name ?? '',
          });
        break;
      }
      case 'departments': {
        const d = departments.find((x) => x.id === id);
        if (d)
          setDeptForm({
            code: d.code ?? '',
            name_uz: d.name_uz ?? '',
            is_total: !!d.is_total,
            company_id: d.company_id ?? '',
          });
        break;
      }
      case 'sections': {
        const s = sections.find((x) => x.id === id);
        if (s)
          setSectionForm({
            department_id: s.department_id ?? '',
            name_uz: s.name_uz ?? '',
          });
        break;
      }
      case 'vehicles': {
        const v = vehicles.find((x) => x.id === id);
        if (v)
          setVehicleForm({
            code: v.code ?? '',
            name_uz: v.name_uz ?? '',
            department_id: v.department_id ?? '',
            fuel_type_id: v.fuel_type_id ?? '',
          });
        break;
      }
      case 'fuel_types': {
        const f = fuelTypes.find((x) => x.id === id);
        if (f)
          setFuelTypeForm({
            code: f.code ?? '',
            name_uz: f.name_uz ?? '',
            unit: f.unit ?? 'litr',
          });
        break;
      }
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
  };

  /* ---------------- submit ---------------- */

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (activeTab === 'companies') {
        const payload = {
          short_name: companyForm.short_name.trim(),
          full_name: companyForm.full_name.trim(),
        };
        if (editingId) {
          await apiClient.put(`/master-data/companies/${editingId}`, payload);
        } else {
          await apiClient.post('/master-data/companies', payload);
        }
      } else if (activeTab === 'departments') {
        const payload = {
          code: deptForm.code.trim(),
          name_uz: deptForm.name_uz.trim(),
          is_total: deptForm.is_total,
          company_id: deptForm.company_id || null,
        };
        if (editingId) {
          await apiClient.put(`/master-data/departments/${editingId}`, payload);
        } else {
          await apiClient.post('/master-data/departments', payload);
        }
      } else if (activeTab === 'sections') {
        const payload = {
          department_id: sectionForm.department_id,
          name_uz: sectionForm.name_uz.trim(),
          name: sectionForm.name_uz.trim(),
        };
        if (editingId) {
          await apiClient.put(`/master-data/sections/${editingId}`, payload);
        } else {
          await apiClient.post('/master-data/sections', payload);
        }
      } else if (activeTab === 'vehicles') {
        const payload = {
          code: vehicleForm.code.trim(),
          name_uz: vehicleForm.name_uz.trim(),
          department_id: vehicleForm.department_id,
          fuel_type_id: vehicleForm.fuel_type_id,
        };
        if (editingId) {
          await apiClient.put(`/master-data/vehicles/${editingId}`, payload);
        } else {
          await apiClient.post('/master-data/vehicles', payload);
        }
      } else if (activeTab === 'fuel_types') {
        const payload = {
          code: fuelTypeForm.code.trim(),
          name_uz: fuelTypeForm.name_uz.trim(),
          unit: fuelTypeForm.unit,
        };
        if (editingId) {
          await apiClient.put(`/master-data/fuel-types/${editingId}`, payload);
        } else {
          await apiClient.post('/master-data/fuel-types', payload);
        }
      }

      toast.success(t('saved'));
      closeModal();
      refreshActive();
    } catch (err) {
      const msg = getErrorMessage(err, t('error'));
      toast.error(`${t('error')}: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- delete ---------------- */

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const pathMap: Record<TabKey, string> = {
        companies: '/master-data/companies',
        departments: '/master-data/departments',
        sections: '/master-data/sections',
        vehicles: '/master-data/vehicles',
        fuel_types: '/master-data/fuel-types',
        fuel_matrix: '/fuel-matrix',
      };
      await apiClient.delete(`${pathMap[activeTab]}/${deleteTarget.id}`);
      toast.success(t('delete'));
      setDeleteTarget(null);
      refreshActive();
    } catch (err) {
      const msg = getErrorMessage(err, t('error'));
      toast.error(`${t('error')}: ${msg}`);
    } finally {
      setDeleting(false);
    }
  };

  return {
    modalOpen, editingId, saving, deleteTarget, setDeleteTarget, deleting,
    deptForm, setDeptForm, sectionForm, setSectionForm, vehicleForm, setVehicleForm,
    fuelTypeForm, setFuelTypeForm, companyForm, setCompanyForm,
    openCreate, openEdit, closeModal, handleSubmit, confirmDelete,
  };
}
