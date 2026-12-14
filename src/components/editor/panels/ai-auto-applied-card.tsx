import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AppliedEditUndoRecord } from './ai-assistant-types';

export interface AiAutoAppliedCardProps {
  record: AppliedEditUndoRecord;
  onUndo: () => void;
}

/**
 * Confirmation card showing the most recent auto-applied AI edit with one-click revert.
 */
export function AiAutoAppliedCard({ record, onUndo }: AiAutoAppliedCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="sm" className="space-y-2.5 border-[var(--semantic-success)]/35">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[var(--semantic-success)] mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {record.title}
            </p>
            <p className="text-[12px] text-[var(--ink-secondary)]">
              {record.description}
            </p>
          </div>
        </div>
        <Badge tone="neutral">{record.modelLabel}</Badge>
      </div>

      {record.warnings.length > 0 && (
        <div className="rounded-lg border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] p-2.5 text-[12px] text-[var(--ink-primary)] space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--semantic-warning)]" aria-hidden="true" />
            <span>{t('editor.aiVerificationNote')}</span>
          </div>
          {record.warnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
        </div>
      )}

      <p className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 text-[12.5px] leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap">
        {record.appliedText}
      </p>

      {record.evidenceUsed.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--semantic-success)]" aria-hidden="true" />
          {record.evidenceUsed.map((ev, i) => (
            <Badge key={i} tone="success">
              {ev}
            </Badge>
          ))}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-0.5">
        <Button
          variant="outline"
          size="sm"
          onClick={onUndo}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('editor.aiUndoEdit')}
        </Button>
      </div>
    </Card>
  );
}

export interface AiUndoToastProps {
  record: AppliedEditUndoRecord;
  onUndo: () => void;
  onDismiss: () => void;
}

/**
 * Floating bottom toast allowing instant revert of the latest auto-applied AI edit.
 */
export function AiUndoToast({ record, onUndo, onDismiss }: AiUndoToastProps) {
  const { t } = useI18n();

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 left-1/2 z-[65] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 text-[var(--ink-primary)] shadow-[var(--shadow-elevated)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[var(--semantic-success)] mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold leading-snug">{record.title}</p>
            <p className="mt-0.5 text-[12px] leading-snug text-[var(--ink-secondary)]">
              {t('editor.aiAppliedVia', { model: record.modelLabel })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="primary"
            size="sm"
            onClick={onUndo}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('editor.undo')}
          </Button>
          <button
            type="button"
            aria-label={t('editor.aiDismissNotification')}
            onClick={onDismiss}
            className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
