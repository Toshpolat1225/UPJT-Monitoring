import { fmtNum, fmtPct } from './format';
import { type useEntryView } from './useEntryView';

export function FuelSummaryCards({ summaryRows }: { summaryRows: ReturnType<typeof useEntryView>['summaryRows'] }) {
  return (
    <>
      <section className="no-print grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Yoqilgʻi summary">
        {summaryRows.map((fuel) => (
          <article key={fuel.fuelTypeId} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-base font-semibold text-foreground">Jami {fuel.fuelName}</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div><dt className="text-muted-foreground">Jami</dt><dd className="font-semibold text-foreground">{fmtNum(fuel.actual)}</dd></div>
              <div><dt className="text-muted-foreground">Limit</dt><dd className="font-semibold text-foreground">{fmtNum(fuel.limit)}</dd></div>
              <div><dt className="text-muted-foreground">Fakt %</dt><dd className="font-semibold text-foreground">{fuel.factPercentage == null ? '—' : fmtPct(fuel.factPercentage)}</dd></div>
              <div><dt className="text-muted-foreground">Ogʻish %</dt><dd className={`font-semibold ${fuel.deviation > 0 ? 'text-destructive' : 'text-foreground'}`}>{fuel.deviationPercentage == null ? '—' : fmtPct(fuel.deviationPercentage)}</dd></div>
            </dl>
          </article>
        ))}
      </section>

      <div className="print-only hidden rounded-xl border border-gray-300 bg-white p-4">
        <h2 className="mb-3 text-base font-semibold text-black">Umumiy hisobot</h2>
        <div className="grid grid-cols-3 gap-3 text-sm text-black">
          {summaryRows.map((fuel) => (
            <div key={`${fuel.fuelTypeId}-print`} className="rounded border border-gray-300 p-2">
              <div className="font-semibold">{fuel.fuelName}</div>
              <div>Jami: {fmtNum(fuel.actual)}</div>
              <div>Limit: {fmtNum(fuel.limit)}</div>
              <div>Fakt %: {fuel.factPercentage == null ? '—' : fmtPct(fuel.factPercentage)}</div>
              <div>Ogʻish %: {fuel.deviationPercentage == null ? '—' : fmtPct(fuel.deviationPercentage)}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
