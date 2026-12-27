import { type FuelType } from '../../types';
import { useI18n, formatUnit } from '../../lib/i18n';
import { EmptyRow } from './ui';
import { RowActions } from './RowActions';

export function FuelTypesTable({ fuelTypes, isAdmin, openEdit, setDeleteTarget }: {
  fuelTypes: FuelType[];
  isAdmin: boolean;
  openEdit: (id: string) => void;
  setDeleteTarget: (target: { id: string; label: string }) => void;
}) {
  const { t, ln, lang } = useI18n();
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('code')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('nameUz')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('unit')}</th>
              {isAdmin && <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">{t('actions')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {fuelTypes.length === 0 ? (
              <EmptyRow colSpan={isAdmin ? 5 : 4} />
            ) : (
              fuelTypes.map((f) => (
                <tr key={f.id} className="transition hover:bg-muted/30">
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{f.code}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{f.name_uz}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className="inline-flex items-center rounded-md bg-muted/60 px-2 py-0.5 text-xs font-medium text-foreground">
                      {formatUnit(f.unit, lang)}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <RowActions
                        onEdit={() => openEdit(f.id)}
                        onDelete={() => setDeleteTarget({ id: f.id, label: ln(f) })}
                      />
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
