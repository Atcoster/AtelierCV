import { Layers } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { StudioDraftVersion } from './use-ai-studio-actions';

export interface AiStudioVersionStripProps {
  versions: StudioDraftVersion[];
  activeVersionIdx: number;
  onSelectVersion: (idx: number) => void;
  disabled?: boolean;
}

export function AiStudioVersionStrip({
  versions,
  activeVersionIdx,
  onSelectVersion,
  disabled = false,
}: AiStudioVersionStripProps) {
  const { t } = useI18n();

  if (versions.length === 0 || (versions.length === 1 && !versions[0]?.isExactClone && !versions[0]?.isMultiImageFusion)) {
    return null;
  }

  return (
    <div
      role="group"
      aria-label={t('templates.aiStudio.versionsBarLabel')}
      className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-2"
    >
      <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {versions.map((item, idx) => {
          const active = idx === activeVersionIdx;
          const label = item.isMultiImageFusion
            ? t('templates.aiStudio.fusionBlendChip')
            : item.isExactClone
              ? t('templates.aiStudio.exactCloneChip')
              : t('templates.aiStudio.variationChip', { num: item.version });
          return (
            <button
              key={`${item.version}-${item.draft.baseTemplateId}-${idx}`}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              title={item.name}
              onClick={() => onSelectVersion(idx)}
              className={cn(
                'font-mono-tabular inline-flex items-center justify-center rounded-full border px-2.5 py-1',
                'min-h-[40px] sm:min-h-[32px] text-[12px] font-medium whitespace-nowrap',
                'transition-colors duration-150 ease-[var(--ease-atelier)]',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                'disabled:opacity-50 disabled:pointer-events-none',
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
