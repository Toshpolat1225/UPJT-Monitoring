import { type Company } from '../../types';
import { useI18n } from '../../lib/i18n';
import { EmptyRow } from './ui';
import { RowActions } from './RowActions';

export function CompaniesTable({ companies, isAdmin, openEdit, setDeleteTarget }: {
  companies: Company[];
  isAdmin: boolean;
  openEdit: (id: string) => void;
  setDeleteTarget: (target: { id: string; label: string }) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('shortName')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('fullName')}</th>
              {isAdmin && <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">{t('actions')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {companies.length === 0 ? (
              <EmptyRow colSpan={isAdmin ? 3 : 2} />
            ) : (
              companies.map((c) => (
                <tr key={c.id} className="transition hover:bg-muted/30">
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{c.short_name}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{c.full_name}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <RowActions
                        onEdit={() => openEdit(c.id)}
                        onDelete={() => setDeleteTarget({ id: c.id, label: c.short_name })}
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
