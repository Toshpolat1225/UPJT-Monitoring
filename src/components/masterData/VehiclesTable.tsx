import { type Department, type FuelType, type Vehicle } from '../../types';
import { useI18n } from '../../lib/i18n';
import { EmptyRow } from './ui';
import { RowActions } from './RowActions';

export function VehiclesTable({ vehicles, departmentName, fuelTypeName, isAdmin, openEdit, setDeleteTarget }: {
  vehicles: Vehicle[];
  departmentName: (id: string | null) => Department | null;
  fuelTypeName: (id: string | null) => FuelType | null;
  isAdmin: boolean;
  openEdit: (id: string) => void;
  setDeleteTarget: (target: { id: string; label: string }) => void;
}) {
  const { t, ln } = useI18n();
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('code')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('nameUz')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('department')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('fuelType')}</th>
              {isAdmin && <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">{t('actions')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {vehicles.length === 0 ? (
              <EmptyRow colSpan={isAdmin ? 6 : 5} />
            ) : (
              vehicles.map((v) => (
                <tr key={v.id} className="transition hover:bg-muted/30">
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{v.code}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{v.name_uz}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {ln(departmentName(v.department_id))}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {ln(fuelTypeName(v.fuel_type_id))}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <RowActions
                        onEdit={() => openEdit(v.id)}
                        onDelete={() => setDeleteTarget({ id: v.id, label: ln(v) })}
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
