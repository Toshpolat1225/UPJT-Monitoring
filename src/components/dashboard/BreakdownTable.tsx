import { Printer } from 'lucide-react';
import { useI18n, formatUnit } from '../../lib/i18n';
import { FUEL_STYLES } from './constants';
import { ceilPct, devCls, fmt, fmtPct, pctCls, selectCls } from './format';
import { type useBreakdownRows } from './useBreakdownRows';
import { type useDashboardData } from './useDashboardData';

export function BreakdownTable({
  data, breakdown, handlePrint,
}: {
  data: ReturnType<typeof useDashboardData>;
  breakdown: ReturnType<typeof useBreakdownRows>;
  handlePrint: () => void;
}) {
  const { t, lang } = useI18n();
  const {
    dailyDateFrom, setDailyDateFrom, dailyDateTo, setDailyDateTo,
    periodDateFrom, setPeriodDateFrom, periodDateTo, setPeriodDateTo,
  } = data;
  const { breakdownRows, block1Valid, block2Valid } = breakdown;

  return (
    <div className="dash-print-area">
      <div className="no-print mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">
          {t('department')} / {t('fuelType')}
        </h2>
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted/30"
        >
          <Printer className="h-4 w-4" />
          {t('print')}
        </button>
      </div>
      <div className="print-table-wrapper overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th
                rowSpan={2}
                className="border-r border-border px-3 py-2.5 text-left font-semibold text-foreground"
              >
                {t('department')} / {t('fuelType')}
              </th>
              <th
                colSpan={4}
                className="border-r border-border px-3 py-2.5 text-center font-semibold text-foreground"
              >
                <div className="no-print flex flex-col items-center gap-1">
                  <span className="text-xs font-semibold text-muted-foreground">{t('period')}</span>
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col items-start">
                      <label className="mb-0.5 block text-[10px] font-medium text-muted-foreground">{t('dateFrom')}</label>
                      <input
                        type="date"
                        value={dailyDateFrom}
                        onChange={(e) => setDailyDateFrom(e.target.value)}
                        className={selectCls}
                      />
                    </div>
                    <div className="flex flex-col items-start">
                      <label className="mb-0.5 block text-[10px] font-medium text-muted-foreground">{t('dateTo')}</label>
                      <input
                        type="date"
                        value={dailyDateTo}
                        onChange={(e) => setDailyDateTo(e.target.value)}
                        className={selectCls}
                      />
                    </div>
                  </div>
                  {!block1Valid && (
                    <span className="text-[10px] font-medium text-destructive">{t('dateRangeError')}</span>
                  )}
                </div>
              </th>
              <th colSpan={4} className="px-3 py-2.5 text-center font-semibold text-foreground">
                <div className="no-print flex flex-col items-center gap-1">
                  <span className="text-xs font-semibold text-muted-foreground">{t('period')}</span>
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col items-start">
                      <label className="mb-0.5 block text-[10px] font-medium text-muted-foreground">{t('dateFrom')}</label>
                      <input
                        type="date"
                        value={periodDateFrom}
                        onChange={(e) => setPeriodDateFrom(e.target.value)}
                        className={selectCls}
                      />
                    </div>
                    <div className="flex flex-col items-start">
                      <label className="mb-0.5 block text-[10px] font-medium text-muted-foreground">{t('dateTo')}</label>
                      <input
                        type="date"
                        value={periodDateTo}
                        onChange={(e) => setPeriodDateTo(e.target.value)}
                        className={selectCls}
                      />
                    </div>
                  </div>
                  {!block2Valid && (
                    <span className="text-[10px] font-medium text-destructive">{t('dateRangeError')}</span>
                  )}
                </div>
              </th>
            </tr>
            <tr className="border-b border-border bg-muted/30">
              <th className="border-l border-border px-3 py-2.5 text-right font-medium text-muted-foreground">
                {t('periodLimit')}
              </th>
              <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">
                {t('periodFact')}
              </th>
              <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">
                {t('periodDeviation')}
              </th>
              <th className="border-r border-border px-3 py-2.5 text-right font-medium text-muted-foreground">
                {t('periodPercent')}
              </th>
              <th className="border-l border-border px-3 py-2.5 text-right font-medium text-muted-foreground">
                {t('periodLimit')}
              </th>
              <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">
                {t('periodFact')}
              </th>
              <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">
                {t('periodDeviation')}
              </th>
              <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">
                {t('periodPercent')}
              </th>
            </tr>
          </thead>
          <tbody>
            {breakdownRows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                  {t('noData')}
                </td>
              </tr>
            )}
            {breakdownRows.map((row) => {
              if (row.type === 'dept-header') {
                return (
                  <tr key={row.id} className="border-b border-border bg-muted/30">
                    <td colSpan={9} className="px-3 py-2.5 font-semibold text-foreground">
                      {row.label}
                    </td>
                  </tr>
                );
              }

              const b1Dev = row.block1Fact - row.block1Limit;
              const b1Pct = ceilPct(row.block1Fact, row.block1Limit);
              const b2Dev = row.block2Fact - row.block2Limit;
              const b2Pct = ceilPct(row.block2Fact, row.block2Limit);
              const isTotal = row.type === 'total';
              const isDepartment = row.type === 'dept-data';
              const isSection = row.type === 'section-data';
              const style = FUEL_STYLES[row.fuelCode] ?? FUEL_STYLES.DIESEL;

              return (
                <tr
                  key={row.id}
                  className={`border-b border-border transition hover:bg-muted/30 ${
                    isTotal ? 'bg-muted/60 font-bold' : isDepartment ? 'bg-primary/5 font-semibold' : isSection ? 'bg-muted/20 text-[13px]' : ''
                  }`}
                >
                  <td className="border-r border-border px-3 py-2.5 text-foreground">
                    <span className={`flex items-center gap-2 ${isSection ? 'pl-5' : ''}`}>
                      {isSection && <span className="text-muted-foreground">└──</span>}
                      <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: style.fact }} />
                      <span>
                        {row.label}
                      </span>
                      <span className="text-xs text-muted-foreground ml-1">({formatUnit(row.unit, lang)})</span>
                    </span>
                  </td>
                  <td className="border-l border-border px-3 py-2.5 text-right text-foreground">
                    {fmt(row.block1Limit)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-foreground">{fmt(row.block1Fact)}</td>
                  <td className={`px-3 py-2.5 text-right ${devCls(b1Dev)}`}>
                    {b1Dev > 0 ? '+' : ''}
                    {fmt(b1Dev)}
                  </td>
                  <td className={`border-r border-border px-3 py-2.5 text-right ${pctCls(b1Pct)}`}>
                    {fmtPct(b1Pct)}
                  </td>
                  <td className="border-l border-border px-3 py-2.5 text-right text-foreground">
                    {fmt(row.block2Limit)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-foreground">{fmt(row.block2Fact)}</td>
                  <td className={`px-3 py-2.5 text-right ${devCls(b2Dev)}`}>
                    {b2Dev > 0 ? '+' : ''}
                    {fmt(b2Dev)}
                  </td>
                  <td className={`px-3 py-2.5 text-right ${pctCls(b2Pct)}`}>{fmtPct(b2Pct)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
