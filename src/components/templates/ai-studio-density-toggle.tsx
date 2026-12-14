import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { DensityLevel } from './ai-studio-helpers';

export function AiStudioDensityToggle({
  density,
  onDensityChange,
  busy,
}: {
  density: DensityLevel;
  onDensityChange: (next: DensityLevel) => void;
  busy: boolean;
}) {
  const { t } = useI18n();
  const options: Array<{ id: DensityLevel; label: string }> = [
    { id: 'compact', label: t('templates.aiStudio.densityCompact') },
    { id: 'balanced', label: t('templates.aiStudio.densityBalanced') },
    { id: 'airy', label: t('templates.aiStudio.densityAiry') },
  ];

  return (
    <div
      role="group"
      aria-label={t('templates.aiStudio.pageDensityHeading')}
      className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-0.5"
    >
      {options.map((opt) => {
        const active = density === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            disabled={busy}
            aria-pressed={active}
            onClick={() => onDensityChange(opt.id)}
            className={cn(
              'h-7 rounded-md px-2.5 text-[11.5px] font-medium transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:opacity-50',
              active
                ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)] shadow-2xs border border-[var(--accent)]/30'
                : 'border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
