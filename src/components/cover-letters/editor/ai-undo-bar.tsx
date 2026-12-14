import { RotateCcw, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export interface AiUndoBarProps {
  templateName: string;
  onUndo: () => void;
  onDismiss: () => void;
}

/**
 * 1-click undo banner displayed after applying an AI polish draft.
 */
export function AiUndoBar({ templateName, onUndo, onDismiss }: AiUndoBarProps) {
  const { t } = useI18n();

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)] bg-[var(--accent-tint)] px-4 py-3 text-[13px] text-[var(--ink-primary)]"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
        <span>{t('coverLetters.undoBarText', { template: templateName })}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onUndo}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('coverLetters.undoButton')}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('coverLetters.dismissUndoAria')}
          onClick={onDismiss}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
