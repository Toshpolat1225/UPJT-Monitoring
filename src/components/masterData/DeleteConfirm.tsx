import { AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { Modal } from './ui';
import { btnDestructive, btnGhost } from './styles';

export function DeleteConfirm({
  deleteTarget, setDeleteTarget, deleting, confirmDelete,
}: {
  deleteTarget: { id: string; label: string } | null;
  setDeleteTarget: (target: null) => void;
  deleting: boolean;
  confirmDelete: () => void;
}) {
  const { t } = useI18n();
  return (
    <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title={t('delete')}>
      {deleteTarget && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>
              {t('confirmDelete')} <span className="font-semibold">{deleteTarget.label}</span>
            </span>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              className={`${btnGhost} flex-1`}
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className={`${btnDestructive} flex-1`}
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {t('delete')}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
