import { Pencil, Trash2 } from 'lucide-react';
import { type FuelType } from '../../types';
import { useI18n, formatUnit } from '../../lib/i18n';
import { fmtNum } from './format';
import { columnFilterCls } from './styles';
import { type EntryRow, type SortKey } from './types';
import { type useEntryFilters } from './useEntryFilters';
import { type useEntryView } from './useEntryView';

type ColumnProps = Pick<ReturnType<typeof useEntryFilters>, 'columnFilters' | 'setColumnFilters'>;

function ColumnFilter({
  columnFilters, setColumnFilters, filterKey, placeholder, type = 'text',
}: ColumnProps & { filterKey: SortKey; placeholder: string; type?: 'text' | 'date' }) {
  return (
    <input
      type={type}
      value={columnFilters[filterKey] ?? ''}
      onChange={(event) => setColumnFilters((current) => ({ ...current, [filterKey]: event.target.value }))}
      placeholder={placeholder}
      aria-label={`${placeholder} filter`}
      className={columnFilterCls}
    />
  );
}

export function EntryTable({
  columnFilters, setColumnFilters, toggleSort, loading, displayedEntries, fuelNumericTotals, numericTotals,
  fuelTypes, openEdit, handleDelete, deletingId, isAdmin,
}: ColumnProps &
  Pick<ReturnType<typeof useEntryView>, 'displayedEntries' | 'fuelNumericTotals' | 'numericTotals'> & {
    toggleSort: (key: SortKey) => void;
    loading: boolean;
    fuelTypes: FuelType[];
    openEdit: (row: EntryRow) => void;
    handleDelete: (row: EntryRow) => void;
    deletingId: string | null;
    isAdmin: boolean;
  }) {
  const { t, ln, lang } = useI18n();
  const columnProps = { columnFilters, setColumnFilters };

  return (
    <div className="print-table-wrapper overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-[1180px] w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th onClick={() => toggleSort('entry_date')} className="cursor-pointer px-3 py-2.5 text-left font-semibold text-foreground">{t('date')}</th>
              <th onClick={() => toggleSort('company')} className="cursor-pointer px-3 py-2.5 text-left font-semibold text-foreground">Kompaniya qisqa nomi</th>
              <th onClick={() => toggleSort('department_name')} className="cursor-pointer px-3 py-2.5 text-left font-semibold text-foreground">Sex</th>
              <th onClick={() => toggleSort('section_name')} className="cursor-pointer px-3 py-2.5 text-left font-semibold text-foreground">{t('section')}</th>
              <th onClick={() => toggleSort('vehicle_name')} className="cursor-pointer px-3 py-2.5 text-left font-semibold text-foreground">{t('vehicle')}</th>
              <th onClick={() => toggleSort('fuel_name')} className="cursor-pointer px-3 py-2.5 text-left font-semibold text-foreground">{t('fuelType')}</th>
              <th onClick={() => toggleSort('opening_balance')} className="cursor-pointer px-3 py-2.5 text-right font-semibold text-foreground">{t('opening')}</th>
              <th onClick={() => toggleSort('received_azs')} className="cursor-pointer px-3 py-2.5 text-right font-semibold text-foreground">{t('receivedAzs')}</th>
              <th onClick={() => toggleSort('transfer_in')} className="cursor-pointer px-3 py-2.5 text-right font-semibold text-foreground">{t('transferIn')}</th>
              <th onClick={() => toggleSort('transfer_out')} className="cursor-pointer px-3 py-2.5 text-right font-semibold text-foreground">{t('transferOut')}</th>
              <th onClick={() => toggleSort('consumption')} className="cursor-pointer px-3 py-2.5 text-right font-semibold text-foreground">{t('consumption')}</th>
              <th onClick={() => toggleSort('closing_balance')} className="cursor-pointer px-3 py-2.5 text-right font-semibold text-foreground">{t('closing')}</th>
              <th className="no-print px-3 py-2.5 text-center font-semibold text-foreground">{t('actions')}</th>
            </tr>
            <tr className="no-print border-b border-border bg-muted/10">
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="entry_date" placeholder="YYYY-MM-DD" type="date" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="company" placeholder="Filter" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="department_name" placeholder="Filter" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="section_name" placeholder="Filter" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="vehicle_name" placeholder="Filter" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="fuel_name" placeholder="Filter" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="opening_balance" placeholder="Min/max" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="received_azs" placeholder="Min/max" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="transfer_in" placeholder="Min/max" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="transfer_out" placeholder="Min/max" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="consumption" placeholder="Min/max" /></th>
              <th className="px-2 py-1.5"><ColumnFilter {...columnProps} filterKey="closing_balance" placeholder="Min/max" /></th>
              <th className="no-print px-2 py-1.5" />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={13} className="px-3 py-8 text-center text-muted-foreground">
                  <div className="inline-flex items-center gap-2">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted border-t-primary" />
                    {t('loading')}
                  </div>
                </td>
              </tr>
            )}
            {!loading && displayedEntries.length === 0 && (
              <tr>
                <td colSpan={13} className="px-3 py-8 text-center text-muted-foreground">
                  {t('noData')}
                </td>
              </tr>
            )}
            {!loading &&
              displayedEntries.map((e) => (
                <tr key={e.id} className="border-b border-border transition hover:bg-muted/30">
                  <td className="px-3 py-2 text-foreground whitespace-nowrap">{e.entry_date}</td>
                  <td className="px-3 py-2 text-muted-foreground">{e.department?.company?.short_name ?? '—'}</td>
                  <td className="px-3 py-2 text-muted-foreground">{e.department ? ln(e.department) : '—'}</td>
                  <td className="px-3 py-2 text-muted-foreground">{e.section ? ln(e.section) : '—'}</td>
                  <td className="px-3 py-2 text-foreground whitespace-nowrap">{e.vehicle ? `${e.vehicle.code} — ${ln(e.vehicle)}` : '—'}</td>
                  <td className="px-3 py-2 text-muted-foreground">{e.fuel_type ? `${ln(e.fuel_type)}` : '—'}{e.fuel_type?.unit ? <span className="ml-1 text-xs text-muted-foreground/70">{formatUnit(e.fuel_type.unit, lang)}</span> : null}</td>
                  <td className="px-3 py-2 text-right text-foreground">{fmtNum(e.opening_balance)}</td>
                  <td className="px-3 py-2 text-right text-foreground">{fmtNum(e.received_azs)}</td>
                  <td className="px-3 py-2 text-right text-foreground">{fmtNum(e.transfer_in)}</td>
                  <td className="px-3 py-2 text-right text-foreground">{fmtNum(e.transfer_out)}</td>
                  <td className="px-3 py-2 text-right text-foreground">{fmtNum(e.consumption)}</td>
                  <td className="px-3 py-2 text-right font-semibold text-foreground">{fmtNum(e.closing_balance)}</td>
                  <td className="no-print px-3 py-2">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(e)}
                        title={t('edit')}
                        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDelete(e)}
                          disabled={deletingId === e.id}
                          title={t('delete')}
                          className="rounded-md p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
          {displayedEntries.length > 0 && (
            <tfoot className="border-t-2 border-border bg-muted/40">
              {Array.from(fuelNumericTotals.entries()).map(([fuelId, totals]) => {
                const fuel = fuelTypes.find((item) => item.id === fuelId);
                return (
                  <tr key={fuelId} className="text-sm">
                    <td className="px-3 py-2" colSpan={6}>{t('total')} ({fuel?.name_uz ?? '—'})</td>
                    <td className="px-3 py-2 text-right">{fmtNum(totals.opening_balance)}</td><td className="px-3 py-2 text-right">{fmtNum(totals.received_azs)}</td><td className="px-3 py-2 text-right">{fmtNum(totals.transfer_in)}</td><td className="px-3 py-2 text-right">{fmtNum(totals.transfer_out)}</td><td className="px-3 py-2 text-right">{fmtNum(totals.consumption)}</td><td className="px-3 py-2 text-right">{fmtNum(totals.closing_balance)}</td><td />
                  </tr>
                );
              })}
              <tr className="font-semibold">
                <td className="px-3 py-2.5" colSpan={6}>{t('total')}</td>
                <td className="px-3 py-2.5 text-right">{fmtNum(numericTotals.opening_balance)}</td><td className="px-3 py-2.5 text-right">{fmtNum(numericTotals.received_azs)}</td><td className="px-3 py-2.5 text-right">{fmtNum(numericTotals.transfer_in)}</td><td className="px-3 py-2.5 text-right">{fmtNum(numericTotals.transfer_out)}</td><td className="px-3 py-2.5 text-right">{fmtNum(numericTotals.consumption)}</td><td className="px-3 py-2.5 text-right">{fmtNum(numericTotals.closing_balance)}</td><td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
