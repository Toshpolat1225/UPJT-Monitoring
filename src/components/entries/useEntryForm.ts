import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import apiClient from '../../lib/client';
import { useI18n } from '../../lib/i18n';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../lib/errorMessage';
import { newRequestId } from '../../lib/requestId';
import { emptyForm, num } from './format';
import { type EntryRow, type FormState } from './types';
import { type useEntriesData } from './useEntriesData';

export function useEntryForm(data: ReturnType<typeof useEntriesData>) {
  const { t } = useI18n();
  const { user, hasAny } = useAuth();
  const isAdmin = hasAny(['admin']);
  const { sections, vehicles, fuelTypes, enabledFuels, loadEntries } = data;

  const requestId = useRef('');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingDisabledFuel, setEditingDisabledFuel] = useState(false);

  // --------------------------------------------------------
  // Derived data for the form
  // --------------------------------------------------------
  const formSections = useMemo(
    () => sections.filter((s) => s.department_id === form.department_id),
    [sections, form.department_id],
  );

  const formVehicles = useMemo(
    () => vehicles.filter((v) =>
      v.department_id === form.department_id &&
      (v.allowed_fuel_type_ids ?? [v.fuel_type_id]).some((fuelId) => enabledFuels.has(`${v.department_id}|${fuelId}`)),
    ),
    [vehicles, form.department_id, enabledFuels],
  );

  const pickerVehicles = useMemo(() => {
    const selectedVehicle = vehicles.find((vehicle) => vehicle.id === form.vehicle_id);
    if (selectedVehicle && !formVehicles.some((vehicle) => vehicle.id === selectedVehicle.id)) {
      return [selectedVehicle, ...formVehicles];
    }
    return formVehicles;
  }, [vehicles, form.vehicle_id, formVehicles]);

  const selectedFuelType = useMemo(
    () => fuelTypes.find((f) => f.id === form.fuel_type_id) ?? null,
    [fuelTypes, form.fuel_type_id],
  );

  const formAllowedFuelTypes = useMemo(() => {
    const vehicle = vehicles.find((item) => item.id === form.vehicle_id);
    const allowedIds = vehicle?.allowed_fuel_type_ids ?? (vehicle?.fuel_type_id ? [vehicle.fuel_type_id] : []);
    return fuelTypes.filter((fuel) =>
      allowedIds.includes(fuel.id) && enabledFuels.has(`${form.department_id}|${fuel.id}`),
    );
  }, [vehicles, fuelTypes, enabledFuels, form.vehicle_id, form.department_id]);

  // The server is authoritative for the balance chain. Fetch the derived
  // opening value only for display; it is never editable or trusted on save.
  useEffect(() => {
    if (!modalOpen || form.id || !form.vehicle_id || !form.fuel_type_id || !form.entry_date) return;
    let active = true;
    void apiClient.get('/entries/opening-balance', {
      params: { vehicle_id: form.vehicle_id, fuel_type_id: form.fuel_type_id, entry_date: form.entry_date },
    }).then(({ data }) => {
      const opening = data?.opening_balance;
      if (active && typeof opening === 'number') {
        setForm((prev) => ({ ...prev, opening_balance: String(opening) }));
      }
    }).catch((error: unknown) => {
      if (active) toast.error(getErrorMessage(error, 'Boshlangʻich qoldiqni olib boʻlmadi'));
    });
    return () => { active = false; };
  }, [modalOpen, form.id, form.vehicle_id, form.fuel_type_id, form.entry_date]);

  // --------------------------------------------------------
  // Modal handlers
  // --------------------------------------------------------
  const openCreate = () => {
    requestId.current = newRequestId();
    setForm(emptyForm());
    setEditingDisabledFuel(false);
    setModalOpen(true);
  };

  const openEdit = (row: EntryRow) => {
    const isFuelEnabled = enabledFuels.has(`${row.department_id}|${row.fuel_type_id}`);
    setForm({
      id: row.id,
      entry_date: row.entry_date,
      department_id: row.department_id,
      section_id: row.section_id ?? '',
      vehicle_id: row.vehicle_id,
      fuel_type_id: row.fuel_type_id,
      opening_balance: String(row.opening_balance ?? ''),
      received_azs: String(row.received_azs ?? ''),
      transfer_in: String(row.transfer_in ?? ''),
      transfer_out: String(row.transfer_out ?? ''),
      consumption: String(row.consumption ?? ''),
      closing_balance: String(row.closing_balance ?? ''),
    });
    // If the existing entry references a disabled fuel, keep it viewable but
    // mark it so the dropdown shows it as a locked selection.
    setEditingDisabledFuel(!isFuelEnabled);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setForm(emptyForm());
    setEditingDisabledFuel(false);
  };

  const handleField = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // When department changes, reset section + vehicle
  const handleDeptChange = (deptId: string) => {
    setForm((prev) => ({
      ...prev,
      department_id: deptId,
      section_id: '',
      vehicle_id: '',
      fuel_type_id: '',
    }));
  };

  // When vehicle changes, auto-fill fuel type from vehicle (only if enabled)
  const handleVehicleChange = (vehicleId: string) => {
    const v = vehicles.find((x) => x.id === vehicleId);
    const allowedFuelIds = (v?.allowed_fuel_type_ids ?? [v?.fuel_type_id]).filter(
      (fuelId): fuelId is string => Boolean(fuelId) && enabledFuels.has(`${v?.department_id}|${fuelId}`),
    );
    setForm((prev) => ({
      ...prev,
      vehicle_id: vehicleId,
      fuel_type_id: allowedFuelIds.length === 1 ? allowedFuelIds[0] : '',
    }));
  };

  // --------------------------------------------------------
  // Save (create or update)
  // --------------------------------------------------------
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error(t('noPermission'));
      return;
    }

    if (!form.department_id || !form.vehicle_id || !form.fuel_type_id || !form.entry_date) {
      toast.error(t('error'));
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);

      // This is display-only. The API resolves opening and closing balances
      // from the persisted chain, so client state cannot alter them.
      const payload = {
        entry_date: form.entry_date,
        department_id: form.department_id,
        section_id: form.section_id || null,
        vehicle_id: form.vehicle_id,
        fuel_type_id: form.fuel_type_id,
        // Opening and closing are server-authoritative chain values.
        received_azs: num(form.received_azs),
        transfer_in: num(form.transfer_in),
        transfer_out: num(form.transfer_out),
        consumption: num(form.consumption),
      };

      if (isEdit) {
        await apiClient.put(`/entries/${form.id}`, payload);
      } else {
        await apiClient.post('/entries/', { ...payload, request_id: requestId.current });
      }

      toast.success(t('saved'));
      closeModal();
      await loadEntries();
    } catch (err) {
      const msg = getErrorMessage(err, 'Saqlab boʻlmadi');
      toast.error(`${t('error')}: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------------
  // Delete
  // --------------------------------------------------------
  const handleDelete = async (row: EntryRow) => {
    if (!isAdmin) return;
    const ok = window.confirm(t('confirmDelete'));
    if (!ok) return;

    setDeletingId(row.id);
    try {
      await apiClient.delete(`/entries/${row.id}`);

      toast.success(t('delete'));
      await loadEntries();
    } catch (err) {
      const msg = getErrorMessage(err, 'Oʻchirib boʻlmadi');
      toast.error(`${t('error')}: ${msg}`);
    } finally {
      setDeletingId(null);
    }
  };

  return {
    modalOpen, form, saving, deletingId, editingDisabledFuel, formSections, pickerVehicles,
    selectedFuelType, formAllowedFuelTypes, openCreate, openEdit, closeModal, handleField,
    handleDeptChange, handleVehicleChange, handleSave, handleDelete,
  };
}
