import { type Company, type Department, type FuelType, type FuelUnit } from '../../types';
import { useI18n, formatUnit } from '../../lib/i18n';
import { Field, FormActions } from './ui';
import { inputClass } from './styles';
import { type TabKey, FUEL_UNITS } from './types';
import { type useMasterDataForm } from './useMasterDataForm';

export function MasterDataForm({
  activeTab, departments, companies, fuelTypes, form, submitLabel,
}: {
  activeTab: TabKey;
  departments: Department[];
  companies: Company[];
  fuelTypes: FuelType[];
  form: ReturnType<typeof useMasterDataForm>;
  submitLabel: string;
}) {
  const { t, ln, lang } = useI18n();
  const {
    saving, closeModal, handleSubmit,
    deptForm, setDeptForm, sectionForm, setSectionForm, vehicleForm, setVehicleForm,
    fuelTypeForm, setFuelTypeForm, companyForm, setCompanyForm,
  } = form;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {activeTab === 'companies' && (
        <>
          <Field label={t('shortName')}>
            <input
              type="text"
              value={companyForm.short_name}
              onChange={(e) => setCompanyForm((f) => ({ ...f, short_name: e.target.value }))}
              required
              className={inputClass}
              placeholder="ABC"
            />
          </Field>
          <Field label={t('fullName')}>
            <input
              type="text"
              value={companyForm.full_name}
              onChange={(e) => setCompanyForm((f) => ({ ...f, full_name: e.target.value }))}
              required
              className={inputClass}
              placeholder="ABC Company LLC"
            />
          </Field>
        </>
      )}
      {activeTab === 'departments' && (
        <>
          <Field label={t('code')}>
            <input
              type="text"
              value={deptForm.code}
              onChange={(e) => setDeptForm((f) => ({ ...f, code: e.target.value }))}
              required
              className={inputClass}
              placeholder="DEP-01"
            />
          </Field>
          <Field label={t('nameUz')}>
            <input
              type="text"
              value={deptForm.name_uz}
              onChange={(e) => setDeptForm((f) => ({ ...f, name_uz: e.target.value }))}
              required
              className={inputClass}
            />
          </Field>
          <Field label={t('company')}>
            <select
              value={deptForm.company_id}
              onChange={(e) => setDeptForm((f) => ({ ...f, company_id: e.target.value }))}
              required
              className={inputClass}
            >
              <option value="">{t('selectCompany')}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.short_name} — {c.full_name}</option>
              ))}
            </select>
          </Field>
          <label className="flex items-center gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              checked={deptForm.is_total}
              onChange={(e) => setDeptForm((f) => ({ ...f, is_total: e.target.checked }))}
              className="h-4 w-4 rounded border-border text-primary focus:ring-ring"
            />
            {t('total')}
          </label>
        </>
      )}

      {activeTab === 'sections' && (
        <>
          <Field label={t('department')}>
            <select
              value={sectionForm.department_id}
              onChange={(e) => setSectionForm((f) => ({ ...f, department_id: e.target.value }))}
              required
              className={inputClass}
            >
              <option value="" disabled>
                —
              </option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {ln(d)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('nameUz')}>
            <input
              type="text"
              value={sectionForm.name_uz}
              onChange={(e) => setSectionForm((f) => ({ ...f, name_uz: e.target.value }))}
              required
              className={inputClass}
            />
          </Field>
        </>
      )}

      {activeTab === 'vehicles' && (
        <>
          <Field label={t('code')}>
            <input
              type="text"
              value={vehicleForm.code}
              onChange={(e) => setVehicleForm((f) => ({ ...f, code: e.target.value }))}
              required
              className={inputClass}
              placeholder="VEH-001"
            />
          </Field>
          <Field label={t('nameUz')}>
            <input
              type="text"
              value={vehicleForm.name_uz}
              onChange={(e) => setVehicleForm((f) => ({ ...f, name_uz: e.target.value }))}
              required
              className={inputClass}
            />
          </Field>
          <Field label={t('department')}>
            <select
              value={vehicleForm.department_id}
              onChange={(e) => setVehicleForm((f) => ({ ...f, department_id: e.target.value }))}
              required
              className={inputClass}
            >
              <option value="" disabled>
                —
              </option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {ln(d)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('fuelType')}>
            <select
              value={vehicleForm.fuel_type_id}
              onChange={(e) => setVehicleForm((f) => ({ ...f, fuel_type_id: e.target.value }))}
              required
              className={inputClass}
            >
              <option value="" disabled>
                —
              </option>
              {fuelTypes.map((f) => (
                <option key={f.id} value={f.id}>
                  {ln(f)} ({formatUnit(f.unit, lang)})
                </option>
              ))}
            </select>
          </Field>
        </>
      )}

      {activeTab === 'fuel_types' && (
        <>
          <Field label={t('code')}>
            <input
              type="text"
              value={fuelTypeForm.code}
              onChange={(e) => setFuelTypeForm((f) => ({ ...f, code: e.target.value }))}
              required
              className={inputClass}
              placeholder="FUEL-01"
            />
          </Field>
          <Field label={t('nameUz')}>
            <input
              type="text"
              value={fuelTypeForm.name_uz}
              onChange={(e) => setFuelTypeForm((f) => ({ ...f, name_uz: e.target.value }))}
              required
              className={inputClass}
            />
          </Field>
          <Field label={t('unit')}>
            <select
              value={fuelTypeForm.unit}
              onChange={(e) => setFuelTypeForm((f) => ({ ...f, unit: e.target.value as FuelUnit }))}
              required
              className={inputClass}
            >
              {FUEL_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}

      <FormActions saving={saving} onCancel={closeModal} submitLabel={submitLabel} />
    </form>
  );
}
