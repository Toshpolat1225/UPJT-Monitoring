import { FileDown, Plus, Printer } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useAuth } from '../context/AuthContext';
import { LoadError } from '../components/LoadError';
import { useEntryFilters } from '../components/entries/useEntryFilters';
import { useEntriesData } from '../components/entries/useEntriesData';
import { useEntryForm } from '../components/entries/useEntryForm';
import { useEntryView } from '../components/entries/useEntryView';
import { exportEntries } from '../components/entries/exportEntries';
import { EntryFilters } from '../components/entries/EntryFilters';
import { FuelSummaryCards } from '../components/entries/FuelSummaryCards';
import { EntryTable } from '../components/entries/EntryTable';
import { EntryFormModal } from '../components/entries/EntryFormModal';

export function EntriesPage() {
  const { t, ln, lang } = useI18n();
  const { hasAny } = useAuth();
  const isAdmin = hasAny(['admin']);

  const filters = useEntryFilters();
  const data = useEntriesData(filters);
  const entryForm = useEntryForm(data);
  const view = useEntryView(filters, data);
  const {
    departments, sections, vehicles, fuelTypes, entries, loading,
    referenceError, entriesError, setReloadKey, loadEntries,
  } = data;
  const { activeFilters } = view;

  const handleExport = () => exportEntries({
    t, ln, lang, loading,
    displayedEntries: view.displayedEntries,
    summaryRows: view.summaryRows,
    filterDateFrom: filters.filterDateFrom,
    filterDateTo: filters.filterDateTo,
    filterDept: filters.filterDept,
  });

  const handlePrint = () => {
    window.print();
  };

  const loadError = referenceError ?? entriesError;
  if (loadError) {
    return (
      <LoadError
        message={loadError}
        onRetry={() => { setReloadKey((key) => key + 1); void loadEntries(); }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Print-only report header */}
      <div className="print-only hidden">
        <h1 className="text-xl font-bold text-black">{t('printReportTitle')}</h1>
        <p className="mt-1 text-sm text-black">
          {t('printDate')}: {new Date().toLocaleDateString('uz-UZ')} {new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
        </p>
        {activeFilters.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-black">
            {activeFilters.map((f) => (
              <span key={f.label}><strong>{f.label}:</strong> {f.value}</span>
            ))}
          </div>
        )}
        <hr className="mt-3 mb-4 border-black" />
      </div>

      {/* Header */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('entries')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('reportingPeriod')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={entryForm.openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            {t('add')}
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted/30"
          >
            <FileDown className="h-4 w-4" />
            {t('exportExcel')}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted/30"
          >
            <Printer className="h-4 w-4" />
            {t('print')}
          </button>
        </div>
      </div>

      {/* Filters */}
      <EntryFilters
        filters={filters}
        departments={departments}
        entries={entries}
        vehicles={vehicles}
        sections={sections}
        fuelTypes={fuelTypes}
      />
      <FuelSummaryCards summaryRows={view.summaryRows} />

      {/* Table */}
      <EntryTable
        columnFilters={filters.columnFilters}
        setColumnFilters={filters.setColumnFilters}
        toggleSort={filters.toggleSort}
        loading={loading}
        displayedEntries={view.displayedEntries}
        fuelNumericTotals={view.fuelNumericTotals}
        numericTotals={view.numericTotals}
        fuelTypes={fuelTypes}
        openEdit={entryForm.openEdit}
        handleDelete={entryForm.handleDelete}
        deletingId={entryForm.deletingId}
        isAdmin={isAdmin}
      />

      {/* Modal */}
      {entryForm.modalOpen && <EntryFormModal entryForm={entryForm} departments={departments} />}
    </div>
  );
}
