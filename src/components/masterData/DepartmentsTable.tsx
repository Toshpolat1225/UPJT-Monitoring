import { type Company, type Department } from '../../types';
import { useI18n } from '../../lib/i18n';
import { EmptyRow } from './ui';
import { RowActions } from './RowActions';

export function DepartmentsTable({ departments, companies, isAdmin, openEdit, setDeleteTarget }: {
  departments: Department[];
  companies: Company[];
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
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('company')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('total')}</th>
              {isAdmin && <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">{t('actions')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {departments.length === 0 ? (
              <EmptyRow colSpan={isAdmin ? 6 : 5} />
            ) : (
              departments.map((d) => (
                <tr key={d.id} className="transition hover:bg-muted/30">
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{d.code}</td>
                  <td className="px-4 py-3 text-sm text-foreground">{d.name_uz}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{companies.find((c) => c.id === d.company_id)?.short_name ?? '—'}</td>
                  <td className="px-4 py-3 text-sm">
                    {d.is_total ? (
                      <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {t('total')}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <RowActions
                        onEdit={() => openEdit(d.id)}
                        onDelete={() => setDeleteTarget({ id: d.id, label: ln(d) })}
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
