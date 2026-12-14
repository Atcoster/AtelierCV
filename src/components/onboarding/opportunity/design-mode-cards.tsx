import { Cpu, ImageUp, LayoutGrid } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';

interface DesignModeCardsProps {
  onFocusCatalog: () => void;
  onOpenAiCreate: () => void;
  onOpenCloneUpload: () => void;
}

/** Three clear Step 2 entry cards: pick a gallery/saved template, create with AI, or clone 1:1 from an image. */
export function DesignModeCards({
  onFocusCatalog,
  onOpenAiCreate,
  onOpenCloneUpload,
}: DesignModeCardsProps) {
  const { t } = useI18n();

  const cards = [
    {
      id: 'choose',
      icon: LayoutGrid,
      title: t('create.designModeChoose'),
      desc: t('create.designModeChooseDesc'),
      onClick: onFocusCatalog,
      accent: false,
    },
    {
      id: 'ai',
      icon: Cpu,
      title: t('create.designModeAi'),
      desc: t('create.designModeAiDesc'),
      onClick: onOpenAiCreate,
      accent: false,
    },
    {
      id: 'clone',
      icon: ImageUp,
      title: t('create.designModeClone'),
      desc: t('create.designModeCloneDesc'),
      onClick: onOpenCloneUpload,
      accent: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={card.onClick}
            className={cn(
              'flex items-start gap-2.5 rounded-xl border p-3 text-left min-h-[64px] transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
              card.accent
                ? 'border-[var(--accent)]/40 bg-[var(--accent-tint)]/35 hover:bg-[var(--accent-tint)]/55'
                : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] hover:bg-[var(--bg-tile)]',
            )}
          >
            <Icon className="h-4 w-4 shrink-0 text-[var(--accent-fg)] mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[var(--ink-primary)]">{card.title}</p>
              <p className="mt-0.5 text-[12px] leading-snug text-[var(--ink-secondary)]">
                {card.desc}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
