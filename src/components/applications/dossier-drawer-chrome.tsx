import { AlertCircle, Trash2, X } from 'lucide-react';
import type { JobApplication } from '@/types';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export function DossierDrawerHeader({
  titleId,
  descId,
  isEditing,
  busy,
  onClose,
}: {
  titleId: string;
  descId: string;
  isEditing: boolean;
  busy: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-tile)] px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
      <div className="min-w-0">
        <h2
          id={titleId}
          className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)] truncate"
        >
          {isEditing ? t('applications.editTitle') : t('applications.modalNewTitle')}
        </h2>
        <p id={descId} className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
          {t('applications.dossierSubtitle')}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('common.close')}
        disabled={busy}
        onClick={onClose}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

export function DossierPartialNotice() {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] p-3.5 text-[13px]"
    >
      <AlertCircle
        className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="font-semibold text-[var(--ink-primary)]">
          {t('applications.extractPartialTitle')}
        </p>
        <p className="mt-0.5 text-[var(--ink-secondary)]">
          {t('applications.extractPartialNotice')}
        </p>
      </div>
    </div>
  );
}

export function DossierDrawerFooter({
  application,
  busy,
  saving,
  extracting,
  onClose,
  onRequestDelete,
}: {
  application: JobApplication | null;
  busy: boolean;
  saving: boolean;
  extracting: boolean;
  onClose: () => void;
  onRequestDelete?: (app: JobApplication) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-tray)] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
      {application && onRequestDelete && (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onRequestDelete(application)}
          leftIcon={
            <Trash2 className="h-3.5 w-3.5 text-[var(--semantic-danger)]" aria-hidden="true" />
          }
          className="text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] hover:text-[var(--semantic-danger)]"
        >
          {t('applications.deleteApplicationBtn')}
        </Button>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2.5 ml-auto">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          type="submit"
          form="application-dossier-form"
          variant="primary"
          loading={saving}
          disabled={extracting}
        >
          {saving
            ? t('common.saving')
            : application
              ? t('applications.saveChanges')
              : t('applications.newApplication')}
        </Button>
      </div>
    </div>
  );
}
