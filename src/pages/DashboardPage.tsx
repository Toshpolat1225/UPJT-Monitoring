import { LoadError } from '../components/LoadError';
import { useI18n } from '../lib/i18n';
import { selectCls } from '../components/dashboard/format';
import { useDashboardData } from '../components/dashboard/useDashboardData';
import { useDashboardMetrics } from '../components/dashboard/useDashboardMetrics';
import { useBreakdownRows } from '../components/dashboard/useBreakdownRows';
import { FuelBarCharts } from '../components/dashboard/FuelBarCharts';
import { FuelSummaryCards } from '../components/dashboard/FuelSummaryCards';
import { DailyTrendCharts } from '../components/dashboard/DailyTrendCharts';
import { BreakdownTable } from '../components/dashboard/BreakdownTable';
import { WarningsList } from '../components/dashboard/WarningsList';

export function DashboardPage() {
  const { t } = useI18n();
  const data = useDashboardData();
  const metrics = useDashboardMetrics(data);
  const breakdown = useBreakdownRows(data, metrics);
  const { dateFrom, setDateFrom, dateTo, setDateTo, loading, loadError, setLoadError, setReloadKey } = data;
  const { orderedFuels, barDataByFuel, fuelSummary, dailyByFuel, warnings } = metrics;

  // --------------------------------------------------------
  // Render
  // --------------------------------------------------------
  const handlePrint = () => {
    window.print();
  };

  if (loadError) {
    return (
      <LoadError
        message={loadError}
        onRetry={() => { setLoadError(null); setReloadKey((key) => key + 1); }}
      />
    );
  }

  return (
    <div className="space-y-6 dash-print-root">
      {/* Print-only report header */}
      <div className="print-only hidden">
        <h1 className="text-xl font-bold text-black">OKMK STTB</h1>
        <p className="mt-1 text-sm text-black">{t('printDashSubtitle')}</p>
        <p className="mt-0.5 text-sm font-semibold text-black">{t('printDashTitle')}</p>
        <p className="mt-0.5 text-sm text-black">
          {t('printDate')}: {new Date().toLocaleDateString('uz-UZ')} {new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
        </p>
        <hr className="mt-3 mb-4 border-black" />
      </div>

      {/* Header + selectors */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('dashboard')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('reportingPeriod')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('dateFrom')}</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={selectCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">{t('dateTo')}</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={selectCls}
            />
          </div>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center rounded-xl border border-border bg-card p-12 shadow-sm">
          <div className="inline-flex items-center gap-2 text-muted-foreground">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted border-t-primary" />
            {t('loading')}
          </div>
        </div>
      )}


      {!loading && (
        <>
          {/* Limit vs Fact — one bar chart per fuel type */}
          <FuelBarCharts orderedFuels={orderedFuels} barDataByFuel={barDataByFuel} />

          {/* Fuel Type Summary — independent cards, each with own scale */}
          <FuelSummaryCards fuelSummary={fuelSummary} />

          {/* Daily Trend — one line chart per fuel type with Limit + Fact */}
          <DailyTrendCharts orderedFuels={orderedFuels} dailyByFuel={dailyByFuel} />

          {/* Breakdown table */}
          <BreakdownTable data={data} breakdown={breakdown} handlePrint={handlePrint} />

          {/* Warnings section */}
          <WarningsList warnings={warnings} />
        </>
      )}
    </div>
  );
}
