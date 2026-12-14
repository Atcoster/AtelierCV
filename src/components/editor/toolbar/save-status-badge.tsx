import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { SaveStatus } from '../types';

export interface SaveStatusBadgeProps {
  saveStatus: SaveStatus;
}

/**
 * Live autosave indicator pill in the editor toolbar.
 */
export function SaveStatusBadge({ saveStatus }: SaveStatusBadgeProps) {
  const { t } = useI18n();

  return (
    <div
      aria-live="polite"
      className={cn(
        'items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] font-medium',
        saveStatus === 'error'
          ? 'inline-flex border-[var(--semantic-danger)]/40 bg-[var(--semantic-danger-bg)]'
          : 'hidden sm:inline-flex border-[var(--border-hairline)] bg-[var(--bg-tile)]',
      )}
    >
      {saveStatus === 'saving' && (
        <>
          <Loader2 className="h-3 w-3 animate-spin text-[var(--ink-muted)]" aria-hidden="true" />
          <span className="text-[var(--ink-secondary)]">{t('editor.savingDraft')}</span>
        </>
      )}
      {saveStatus === 'saved' && (
        <>
          <Check className="h-3 w-3 text-[var(--semantic-success)]" aria-hidden="true" />
          <span className="text-[var(--ink-secondary)]">{t('common.saved')}</span>
        </>
      )}
      {saveStatus === 'unsaved' && (
        <span className="text-[var(--ink-muted)]">{t('editor.unsavedChanges')}</span>
      )}
      {saveStatus === 'error' && (
        <>
          <AlertCircle className="h-3 w-3 text-[var(--semantic-danger)]" aria-hidden="true" />
          <span className="text-[var(--semantic-danger)]">{t('errors.saveFailed')}</span>
        </>
      )}
    </div>
  );
}
