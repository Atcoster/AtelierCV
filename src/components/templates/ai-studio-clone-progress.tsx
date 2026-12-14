import { Check, Loader2, ScanSearch } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

const STAGE_KEYS = [
  'templates.aiStudio.cloneStageGrid',
  'templates.aiStudio.cloneStagePigments',
  'templates.aiStudio.cloneStageGeometry',
  'templates.aiStudio.cloneStageCalibrate',
] as const;

export function AiStudioCloneProgress({ activeStage }: { activeStage: number }) {
  const { t } = useI18n();
  const clamped = Math.max(0, Math.min(STAGE_KEYS.length - 1, activeStage));

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-primary)]">
          <ScanSearch className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
          {t('templates.aiStudio.cloneStageTitle')}
        </span>
        <span className="font-mono-tabular text-[11px] font-medium text-[var(--ink-muted)]">
          {clamped + 1}/{STAGE_KEYS.length}
        </span>
      </div>

      <div className="space-y-1.5" role="status" aria-live="polite">
        {STAGE_KEYS.map((key, idx) => {
          const done = idx < clamped;
          const active = idx === clamped;
          return (
            <div
              key={key}
              className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[12px] transition-opacity ${
                active
                  ? 'border-[var(--accent)]/40 bg-[var(--accent-tint)] text-[var(--ink-primary)] font-medium'
                  : done
                    ? 'border-[var(--border-hairline)] bg-[var(--bg-tray)] text-[var(--ink-secondary)]'
                    : 'border-transparent bg-transparent text-[var(--ink-muted)] opacity-60'
              }`}
            >
              {done ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
              ) : active ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--accent-fg)]" aria-hidden="true" />
              ) : (
                <span className="h-3.5 w-3.5 shrink-0 flex items-center justify-center">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                </span>
              )}
              <span className="truncate">{t(key)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
