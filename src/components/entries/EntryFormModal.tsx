import { X } from 'lucide-react';
import { type Department } from '../../types';
import { useI18n } from '../../lib/i18n';
import { fmtNum } from './format';
import { inputCls, labelCls } from './styles';
import { type useEntryForm } from './useEntryForm';
import { VehiclePicker } from './VehiclePicker';

export function EntryFormModal({
  entryForm, departments,
}: {
  entryForm: ReturnType<typeof useEntryForm>;
  departments: Department[];
}) {
  const { t, ln } = useI18n();
  const {
    form, saving, editingDisabledFuel, formSections, pickerVehicles, selectedFuelType, formAllowedFuelTypes,
    closeModal, handleSave, handleField, handleDeptChange, handleVehicleChange,
  } = entryForm;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={closeModal}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-border bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-foreground">
            {form.id ? t('edit') : t('newEntry')}
          </h2>
          <button
            type="button"
            onClick={closeModal}
            className="rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="max-h-[70vh] overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Date */}
            <div>
              <label className={labelCls}>{t('date')}</label>
              <input
                type="date"
                value={form.entry_date}
                onChange={(e) => handleField('entry_date', e.target.value)}
                required
                className={inputCls}
              />
            </div>

            {/* Department */}
            <div>
              <label className={labelCls}>{t('department')} *</label>
              <select
                value={form.department_id}
                onChange={(e) => handleDeptChange(e.target.value)}
                required
                className={inputCls}
              >
                <option value="">—</option>
                {departments
                  .filter((d) => !d.is_total)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {ln(d)}
                    </option>
                  ))}
              </select>
            </div>

            {/* Section */}
            <div>
              <label className={labelCls}>{t('section')}</label>
              <select
                value={form.section_id}
                onChange={(e) => handleField('section_id', e.target.value)}
                disabled={!form.department_id}
                className={inputCls}
              >
                <option value="">{form.department_id ? t('all') : t('selectDepartmentFirst')}</option>
                {formSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {ln(s)}
                  </option>
                ))}
              </select>
              {form.department_id && formSections.length === 0 && (
                <p className="mt-1 text-xs text-muted-foreground">{t('noSectionsForDept')}</p>
              )}
            </div>

            {/* Vehicle */}
            <div>
              <label className={labelCls}>{t('vehicle')} *</label>
              <VehiclePicker
                vehicles={pickerVehicles}
                value={form.vehicle_id}
                onChange={handleVehicleChange}
                getName={ln}
                disabled={!form.department_id}
                placeholder={form.department_id ? 'Kod, nomi yoki ID boʻyicha qidiring' : t('selectDepartmentFirst')}
              />
            </div>

            {/* Fuel type is constrained by the selected vehicle. */}
            <div>
              <label className={labelCls}>{t('fuelType')}</label>
              {editingDisabledFuel ? (
                <div className={`${inputCls} flex items-center gap-2 border-orange-300 bg-orange-50/50`}>
                  <span className="text-foreground">{selectedFuelType ? ln(selectedFuelType) : '—'}</span>
                  <span className="text-xs text-orange-600">({t('disabled')})</span>
                </div>
              ) : formAllowedFuelTypes.length > 1 ? (
                <select
                  value={form.fuel_type_id}
                  onChange={(e) => handleField('fuel_type_id', e.target.value)}
                  required
                  className={inputCls}
                >
                  <option value="">—</option>
                  {formAllowedFuelTypes.map((fuel) => (
                    <option key={fuel.id} value={fuel.id}>{ln(fuel)}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={selectedFuelType ? ln(selectedFuelType) : ''}
                  readOnly
                  placeholder="—"
                  className={`${inputCls} cursor-not-allowed`}
                />
              )}
              {/* hidden field to keep fuel_type_id in form state */}
              <input type="hidden" value={form.fuel_type_id} />
            </div>

            {/* Numeric inputs */}
            <div>
              <label className={labelCls}>{t('opening')}</label>
              <input
                type="number"
                step="any"
                value={form.opening_balance}
                readOnly
                aria-readonly="true"
                className={`${inputCls} cursor-not-allowed`}
              />
            </div>

            <div>
              <label className={labelCls}>{t('receivedAzs')}</label>
              <input
                type="number"
                step="any"
                value={form.received_azs}
                onChange={(e) => handleField('received_azs', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>{t('transferIn')}</label>
              <input
                type="number"
                step="any"
                value={form.transfer_in}
                onChange={(e) => handleField('transfer_in', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>{t('transferOut')}</label>
              <input
                type="number"
                step="any"
                value={form.transfer_out}
                onChange={(e) => handleField('transfer_out', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>{t('consumption')}</label>
              <input
                type="number"
                step="any"
                value={form.consumption}
                onChange={(e) => handleField('consumption', e.target.value)}
                className={inputCls}
              />
            </div>

            {/* Closing balance is calculated by the backend after save. */}
            <div>
              <label className={labelCls}>{t('closing')}</label>
              <input
                type="text"
                value={form.closing_balance ? fmtNum(Number(form.closing_balance)) : 'Backend hisoblaydi'}
                readOnly
                className={`${inputCls} cursor-not-allowed font-semibold`}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={closeModal}
              disabled={saving}
              className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted/30 disabled:opacity-60"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving || !form.vehicle_id || !form.fuel_type_id}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
            >
              {saving ? t('loading') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
