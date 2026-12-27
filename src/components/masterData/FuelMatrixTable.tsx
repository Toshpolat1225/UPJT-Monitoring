import { Loader2 } from 'lucide-react';
import { type Department, type DepartmentFuelMatrix, type FuelType } from '../../types';
import { useI18n } from '../../lib/i18n';
import { EmptyRow } from './ui';

export function FuelMatrixTable({ departments, fuelTypes, matrix, matrixSaving, canEditMatrix, toggleMatrixCell }: {
  departments: Department[];
  fuelTypes: FuelType[];
  matrix: DepartmentFuelMatrix[];
  matrixSaving: Record<string, boolean>;
  canEditMatrix: boolean;
  toggleMatrixCell: (deptId: string, fuelId: string, currentEnabled: boolean) => void;
}) {
  const { t, ln } = useI18n();
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('department')}</th>
              {fuelTypes.map((f) => (
                <th key={f.id} className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">
                  {ln(f)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {departments.length === 0 || fuelTypes.length === 0 ? (
              <EmptyRow colSpan={fuelTypes.length + 1} />
            ) : (
              departments.map((d) => (
                <tr key={d.id} className="transition hover:bg-muted/30">
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{ln(d)}</td>
                  {fuelTypes.map((f) => {
                    const cell = matrix.find(
                      (m) => m.department_id === d.id && m.fuel_type_id === f.id,
                    );
                    const cellKey = `${d.id}-${f.id}`;
                    const isSaving = !!matrixSaving[cellKey];
                    return (
                      <td key={f.id} className="px-4 py-3 text-center">
                        {isSaving ? (
                          <Loader2 className="mx-auto h-4 w-4 animate-spin text-muted-foreground" />
                        ) : (
                          <input
                            type="checkbox"
                            checked={cell?.enabled ?? false}
                            disabled={!canEditMatrix}
                            onChange={() =>
                              toggleMatrixCell(d.id, f.id, cell?.enabled ?? false)
                            }
                            className="h-4 w-4 cursor-pointer rounded border-border text-primary focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!canEditMatrix && (
        <div className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
          {t('fuelMatrixHint')}
        </div>
      )}
    </div>
  );
}
