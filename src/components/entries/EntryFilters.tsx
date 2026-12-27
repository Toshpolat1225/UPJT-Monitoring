import { type Department, type FuelType, type Section, type Vehicle } from '../../types';
import { useI18n } from '../../lib/i18n';
import { inputCls, labelCls } from './styles';
import { type EntryRow } from './types';
import { type useEntryFilters } from './useEntryFilters';

export function EntryFilters({
  filters, departments, entries, vehicles, sections, fuelTypes,
}: {
  filters: ReturnType<typeof useEntryFilters>;
  departments: Department[];
  entries: EntryRow[];
  vehicles: Vehicle[];
  sections: Section[];
  fuelTypes: FuelType[];
}) {
  const { t, ln } = useI18n();
  const {
    filterDateFrom, setFilterDateFrom, filterDateTo, setFilterDateTo, filterDept, setFilterDept,
    filterVehicle, setFilterVehicle, filterCompany, setFilterCompany, filterSection, setFilterSection,
    filterFuel, setFilterFuel, search, setSearch,
  } = filters;

  return (
    <div className="no-print flex flex-wrap items-end gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div>
        <label className={labelCls}>{t('dateFrom')}</label>
        <input
          type="date"
          value={filterDateFrom}
          onChange={(e) => setFilterDateFrom(e.target.value)}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>{t('dateTo')}</label>
        <input
          type="date"
          value={filterDateTo}
          onChange={(e) => setFilterDateTo(e.target.value)}
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>{t('department')}</label>
        <select
          value={filterDept}
          onChange={(e) => setFilterDept(e.target.value)}
          className={inputCls}
        >
          <option value="">{t('all')}</option>
          {departments
            .filter((d) => !d.is_total)
            .map((d) => (
              <option key={d.id} value={d.id}>
                {ln(d)}
              </option>
            ))}
        </select>
      </div>
      <div>
        <label className={labelCls}>Kompaniya qisqa nomi</label>
        <select
          value={filterCompany}
          onChange={(e) => setFilterCompany(e.target.value)}
          className={inputCls}
        >
          <option value="">{t('all')}</option>
          {[...new Set(entries.map((entry) => entry.department?.company?.short_name).filter(Boolean) as string[])].map((company) => (
            <option key={company} value={company}>{company}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls}>{t('vehicle')}</label>
        <select
          value={filterVehicle}
          onChange={(e) => setFilterVehicle(e.target.value)}
          className={inputCls}
        >
          <option value="">{t('all')}</option>
          {vehicles
            .filter((v) => !filterDept || v.department_id === filterDept)
            .map((v) => (
              <option key={v.id} value={v.id}>
                {v.code} — {ln(v)}
              </option>
            ))}
        </select>
      </div>
      <div><label className={labelCls}>{t('section')}</label><select value={filterSection} onChange={(e) => setFilterSection(e.target.value)} className={inputCls}><option value="">{t('all')}</option>{sections.map((x) => <option key={x.id} value={x.id}>{ln(x)}</option>)}</select></div>
      <div><label className={labelCls}>{t('fuelType')}</label><select value={filterFuel} onChange={(e) => setFilterFuel(e.target.value)} className={inputCls}><option value="">{t('all')}</option>{fuelTypes.map((x) => <option key={x.id} value={x.id}>{ln(x)}</option>)}</select></div>
      <div><label className={labelCls}>Qidirish</label><input value={search} onChange={(e) => setSearch(e.target.value)} className={inputCls} placeholder="Texnika, kompaniya..." /></div>
    </div>
  );
}
