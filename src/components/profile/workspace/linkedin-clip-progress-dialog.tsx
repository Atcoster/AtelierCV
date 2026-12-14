import * as React from 'react';
import { CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { Button, Dialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export interface LinkedinClipProgressDialogProps {
  open: boolean;
  onCancel: () => void;
}

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function LinkedinClipProgressDialog({
  open,
  onCancel,
}: LinkedinClipProgressDialogProps) {
  const { t } = useI18n();
  const [elapsedSec, setElapsedSec] = React.useState(0);

  React.useEffect(() => {
    if (!open) {
      setElapsedSec(0);
      return;
    }
    setElapsedSec(0);
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={t('profile.linkedinClipReceivingTitle')}
      description={t('profile.linkedinClipReceivingDesc')}
      size="sm"
      closeDisabled
      footer={
        <Button variant="outline" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      }
    >
      <div className="space-y-4" aria-busy="true">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-full bg-[var(--accent-tint)] border border-[var(--accent)]/40 flex items-center justify-center shrink-0">
              <Loader2
                className="h-5 w-5 animate-spin text-[var(--accent-fg)]"
                aria-hidden="true"
              />
            </div>
            <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] leading-snug">
              {t('profile.linkedinClipStepAnalyzing')}
            </p>
          </div>
          <span className="font-mono-tabular shrink-0 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-1 text-[13px] font-semibold text-[var(--accent-fg)]">
            {formatElapsed(elapsedSec)}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tray)]">
          <div className="h-full w-1/3 rounded-full bg-[var(--accent)] atelier-progress-bar" />
        </div>

        <ul className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-3.5 space-y-2.5">
          <li className="flex items-center gap-2.5 text-[13px] text-[var(--ink-secondary)]">
            <CheckCircle2
              className="h-4 w-4 text-[var(--semantic-success)] shrink-0"
              aria-hidden="true"
            />
            <span>{t('profile.linkedinClipStepReceived')}</span>
          </li>
          <li className="flex items-center gap-2.5 text-[13px] font-semibold text-[var(--ink-primary)]">
            <Loader2
              className="h-4 w-4 animate-spin text-[var(--accent-fg)] shrink-0"
              aria-hidden="true"
            />
            <span>{t('profile.linkedinClipStepAnalyzing')}</span>
          </li>
          <li className="flex items-center gap-2.5 text-[13px] text-[var(--ink-muted)]">
            <Circle className="h-4 w-4 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
            <span>{t('profile.linkedinClipStepReview')}</span>
          </li>
        </ul>

        <p className="text-[12px] leading-relaxed text-[var(--ink-muted)]">
          {t('profile.linkedinClipAiWaitHint')}
        </p>
      </div>
    </Dialog>
  );
}
