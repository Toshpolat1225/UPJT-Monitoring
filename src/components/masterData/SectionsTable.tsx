import { type Department, type Section } from '../../types';
import { useI18n } from '../../lib/i18n';
import { EmptyRow } from './ui';
import { RowActions } from './RowActions';

export function SectionsTable({ sections, departmentName, isAdmin, openEdit, setDeleteTarget }: {
  sections: Section[];
  departmentName: (id: string | null) => Department | null;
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
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('department')}</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{t('nameUz')}</th>
              {isAdmin && <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground">{t('actions')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sections.length === 0 ? (
              <EmptyRow colSpan={isAdmin ? 4 : 3} />
            ) : (
              sections.map((s) => (
                <tr key={s.id} className="transition hover:bg-muted/30">
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {ln(departmentName(s.department_id))}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{s.name_uz}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <RowActions
                        onEdit={() => openEdit(s.id)}
                        onDelete={() => setDeleteTarget({ id: s.id, label: ln(s) })}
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
