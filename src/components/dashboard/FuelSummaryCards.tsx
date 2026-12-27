import { Fuel } from 'lucide-react';
import { useI18n, formatUnit } from '../../lib/i18n';
import { LIMIT_OVER_PCT, LIMIT_WARN_PCT } from '../../lib/config';
import { FUEL_STYLES } from './constants';
import { fmt, fmtPct } from './format';
import { type useDashboardMetrics } from './useDashboardMetrics';

export function FuelSummaryCards({ fuelSummary }: Pick<ReturnType<typeof useDashboardMetrics>, 'fuelSummary'>) {
  const { t, ln, lang } = useI18n();

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {fuelSummary.map((fs) => {
        const style = FUEL_STYLES[fs.fuel.code] ?? FUEL_STYLES.DIESEL;
        const barWidth = Math.min(fs.pct, 100);
        return (
          <div
            key={fs.fuel.id}
            className="rounded-xl border border-border bg-card p-5 shadow-sm"
            style={{ borderTop: `3px solid ${style.fact}` }}
          >
            <div className="mb-3 flex items-center gap-2">
              <Fuel className="h-5 w-5" style={{ color: style.fact }} />
              <h2 className="text-base font-semibold text-foreground">{ln(fs.fuel)}</h2>
              <span className="text-xs text-muted-foreground">({formatUnit(fs.fuel.unit, lang)})</span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t('fact')}</p>
                <p className="text-xl font-bold text-foreground">{fmt(fs.fact)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">{t('limit')}</p>
                <p className="text-xl font-semibold text-muted-foreground">{fmt(fs.lim)}</p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs font-medium text-green-600">{t('economy')}</span>
              <span
                className={`text-sm font-semibold ${
                  fs.lim - fs.fact > 0
                    ? 'text-green-600'
                    : fs.lim - fs.fact < 0
                      ? 'text-destructive'
                      : 'text-muted-foreground'
                }`}
              >
                {fmt(fs.lim - fs.fact)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{t('percent')}</span>
              <span
                className={`text-sm font-bold ${
                  fs.pct >= LIMIT_OVER_PCT ? 'text-destructive' : fs.pct >= LIMIT_WARN_PCT ? 'text-orange-600' : 'text-primary'
                }`}
              >
                {fmtPct(fs.pct)}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-muted/60">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${barWidth}%`,
                  backgroundColor: fs.pct >= LIMIT_OVER_PCT ? 'hsl(var(--chart-over))' : style.fact,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
