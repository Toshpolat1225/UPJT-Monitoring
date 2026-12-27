import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { FUEL_STYLES } from './constants';
import { type useDashboardMetrics } from './useDashboardMetrics';

export function DailyTrendCharts({
  orderedFuels, dailyByFuel,
}: Pick<ReturnType<typeof useDashboardMetrics>, 'orderedFuels' | 'dailyByFuel'>) {
  const { t, ln } = useI18n();

  return (
    <div className="grid grid-cols-1 gap-4">
      {orderedFuels.map((ft) => {
        const style = FUEL_STYLES[ft.code] ?? FUEL_STYLES.DIESEL;
        const chartData = dailyByFuel[ft.id] ?? [];
        return (
          <div key={ft.id} className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5" style={{ color: style.fact }} />
              <h2 className="text-base font-semibold text-foreground">
                {t('dailyTrend')} — {ln(ft)}
              </h2>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="limit" name={t('limit')} stroke={style.limit} strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="fact" name={t('fact')} stroke={style.fact} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        );
      })}
    </div>
  );
}
