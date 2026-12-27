import { Pencil, Trash2 } from 'lucide-react';
import { useI18n } from '../../lib/i18n';

export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex justify-end gap-1.5">
      <button
        type="button"
        onClick={onEdit}
        className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
        aria-label={t('edit')}
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
        aria-label={t('delete')}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
