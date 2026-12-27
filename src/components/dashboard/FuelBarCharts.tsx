import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ResponsiveContainer } from 'recharts';
import { Gauge } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { FUEL_STYLES } from './constants';
import { devCls, fmt } from './format';
import { type useDashboardMetrics } from './useDashboardMetrics';

export function FuelBarCharts({
  orderedFuels, barDataByFuel,
}: Pick<ReturnType<typeof useDashboardMetrics>, 'orderedFuels' | 'barDataByFuel'>) {
  const { t, ln } = useI18n();

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {orderedFuels.map((ft) => {
        const style = FUEL_STYLES[ft.code] ?? FUEL_STYLES.DIESEL;
        const chartData = (barDataByFuel[ft.id] ?? []).map((r) => ({
          ...r,
          saved: Math.max(0, r.limit - r.fact),
        }));
        return (
          <div key={ft.id} className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Gauge className="h-5 w-5" style={{ color: style.fact }} />
              <h2 className="text-base font-semibold text-foreground">
                {t('limitVsFact')} — {ln(ft)}
              </h2>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" angle={-30} textAnchor="end" height={60} />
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
                <Bar dataKey="limit" name={t('limit')} fill={style.limit} radius={[4, 4, 0, 0]} />
                <Bar dataKey="fact" name={t('fact')} fill={style.fact} radius={[4, 4, 0, 0]} />
                <Bar dataKey="saved" name={t('economy')} fill="hsl(var(--chart-economy))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="border-r border-border px-3 py-2 text-left font-semibold text-foreground">
                      {t('department')}
                    </th>
                    <th className="border-r border-border px-3 py-2 text-right font-semibold text-foreground">
                      {t('fact')}
                    </th>
                    <th className="border-r border-border px-3 py-2 text-right font-semibold text-foreground">
                      {t('limit')}
                    </th>
                    <th className="px-3 py-2 text-right font-semibold text-foreground">
                      {t('economy')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                        {t('noData')}
                      </td>
                    </tr>
                  )}
                  {chartData.map((row) => {
                    const saved = row.limit - row.fact;
                    return (
                      <tr key={row.name} className="border-b border-border transition hover:bg-muted/30">
                        <td className="border-r border-border px-3 py-2 text-foreground">{row.name}</td>
                        <td className="border-r border-border px-3 py-2 text-right text-foreground">{fmt(row.fact)}</td>
                        <td className="border-r border-border px-3 py-2 text-right text-foreground">{fmt(row.limit)}</td>
                        <td className={`px-3 py-2 text-right ${devCls(saved)}`}>
                          {saved > 0 ? '+' : ''}{fmt(saved)}
                        </td>
                      </tr>
                    );
                  })}
                  {chartData.length > 0 && (() => {
                    const totalFact = chartData.reduce((s, r) => s + r.fact, 0);
                    const totalLimit = chartData.reduce((s, r) => s + r.limit, 0);
                    const totalSaved = totalLimit - totalFact;
                    return (
                      <tr className="bg-muted/60 font-bold">
                        <td className="border-r border-border px-3 py-2 text-foreground">{t('total')}</td>
                        <td className="border-r border-border px-3 py-2 text-right text-foreground">{fmt(totalFact)}</td>
                        <td className="border-r border-border px-3 py-2 text-right text-foreground">{fmt(totalLimit)}</td>
                        <td className={`px-3 py-2 text-right ${devCls(totalSaved)}`}>
                          {totalSaved > 0 ? '+' : ''}{fmt(totalSaved)}
                        </td>
                      </tr>
                    );
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
