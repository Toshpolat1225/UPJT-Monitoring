import { AlertTriangle } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { LIMIT_OVER_PCT } from '../../lib/config';
import { fmt, fmtPct } from './format';
import { type Warning } from './types';

export function WarningsList({ warnings }: { warnings: Warning[] }) {
  const { t } = useI18n();

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <AlertTriangle className="h-5 w-5 text-orange-600" />
        <h2 className="text-base font-semibold text-foreground">{t('alerts')}</h2>
      </div>
      {warnings.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t('noAlerts')}</p>
      ) : (
        <div className="space-y-2">
          {warnings.map((w) => {
            const over = w.pct >= LIMIT_OVER_PCT;
            return (
              <div
                key={w.id}
                className={`flex items-center justify-between rounded-lg border px-4 py-3 ${
                  over
                    ? 'border-destructive/30 bg-destructive/5'
                    : 'border-orange-600/30 bg-orange-600/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <AlertTriangle
                    className={`h-4 w-4 ${over ? 'text-destructive' : 'text-orange-600'}`}
                  />
                  <span className="text-sm font-medium text-foreground">{w.label}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-muted-foreground">
                    {fmt(w.mtdFact)} / {fmt(w.mtdLimit)}
                  </span>
                  <span
                    className={`text-sm font-bold ${over ? 'text-destructive' : 'text-orange-600'}`}
                  >
                    {fmtPct(w.pct)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
