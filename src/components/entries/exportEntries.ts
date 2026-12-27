import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { formatUnit, type useI18n } from '../../lib/i18n';
import { exportNumber } from './format';
import { type EntryRow } from './types';
import { type useEntryView } from './useEntryView';

type ExportParams = Pick<ReturnType<typeof useI18n>, 't' | 'ln' | 'lang'> &
  Pick<ReturnType<typeof useEntryView>, 'displayedEntries' | 'summaryRows'> & {
    loading: boolean;
    filterDateFrom: string;
    filterDateTo: string;
    filterDept: string;
  };

// --------------------------------------------------------
// Excel export (filtered data + the same summary as the screen)
// --------------------------------------------------------
export function exportEntries({
  t, ln, lang, displayedEntries, summaryRows, loading, filterDateFrom, filterDateTo, filterDept,
}: ExportParams) {
  const entryToExportRow = (e: EntryRow): (string | number)[] => [
    e.entry_date,
    e.department?.company?.short_name ?? '—',
    e.department ? ln(e.department) : '—',
    e.section ? ln(e.section) : '—',
    e.vehicle ? `${e.vehicle.code} — ${ln(e.vehicle)}` : '—',
    e.fuel_type
      ? `${ln(e.fuel_type)}${e.fuel_type.unit ? ` ${formatUnit(e.fuel_type.unit, lang)}` : ''}`
      : '—',
    exportNumber(e.opening_balance),
    exportNumber(e.received_azs),
    exportNumber(e.transfer_in),
    exportNumber(e.transfer_out),
    exportNumber(e.consumption),
    exportNumber(e.closing_balance),
  ];

  if (loading) {
    toast.error(t('loading'));
    return;
  }

  const headers = [
    t('date'),
    'Kompaniya qisqa nomi',
    t('department'),
    t('section'),
    t('vehicle'),
    t('fuelType'),
    t('opening'),
    t('receivedAzs'),
    t('transferIn'),
    t('transferOut'),
    t('consumption'),
    t('closing'),
  ];

  const dataRows = displayedEntries.map(entryToExportRow);

  const aoa: (string | number)[][] = [headers, ...dataRows];

  aoa.push([]);
  aoa.push(['Yoqilgʻi turi', 'Jami', 'Limit', 'Fakt %', 'Ogʻish %']);
  for (const ft of summaryRows) {
    aoa.push([ft.fuelName, ft.actual, ft.limit, ft.factPercentage ?? '—', ft.deviationPercentage ?? '—']);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Auto column widths
  const colWidths = headers.map((h, i) => {
    let maxLen = String(h).length;
    for (const row of dataRows) {
      const val = String(row[i] ?? '');
      if (val.length > maxLen) maxLen = val.length;
    }
    return { wch: Math.min(Math.max(maxLen + 2, 10), 40) };
  });
  ws['!cols'] = colWidths;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Kunlik kiritish');
  const fileName = `entries_${filterDateFrom}_to_${filterDateTo}${filterDept ? `_${filterDept.slice(0, 8)}` : ''}.xlsx`;
  XLSX.writeFile(wb, fileName);
  toast.success(t('exportExcel'));
}
