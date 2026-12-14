import { Select, Switch } from '@/components/ui';
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  useI18n,
  type AppLocale,
} from '@/lib/i18n';
import type { CVDesignConfig, PaperFormat } from '@/types';
import { updatePaperFormat } from './canvas-helpers';

export interface CanvasViewPopoverProps {
  design: CVDesignConfig;
  showMarginGuides: boolean;
  onDesignChange: (next: CVDesignConfig) => void;
  onToggleMarginGuides: () => void;
}

/**
 * Compact sheet & view settings popover opened from the floating canvas pill.
 */
export function CanvasViewPopover({
  design,
  showMarginGuides,
  onDesignChange,
  onToggleMarginGuides,
}: CanvasViewPopoverProps) {
  const { t } = useI18n();

  return (
    <div
      role="dialog"
      aria-label={t('editor.viewOptionsAria')}
      className="no-print absolute bottom-full right-0 mb-2 w-64 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-10rem)] overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 shadow-[var(--shadow-elevated)] space-y-2.5"
    >
      <Select
        label={t('editor.paperSizeAria')}
        value={design.paperSize.format}
        onChange={(e) =>
          onDesignChange(updatePaperFormat(design, e.target.value as PaperFormat))
        }
        className="min-h-[44px] sm:min-h-[32px] text-[16px] sm:text-[12px]"
        options={[
          { value: 'A4', label: t('editor.paperA4') },
          { value: 'Letter', label: t('editor.paperLetter') },
          { value: 'Custom', label: t('editor.paperCustom') },
        ]}
      />

      {design.paperSize.format === 'Custom' && (
        <div className="flex items-center gap-1.5 text-[12px] tabular-nums">
          <input
            type="number"
            aria-label={t('editor.paperWidthAria')}
            min={100}
            max={400}
            value={design.paperSize.widthMm}
            onChange={(e) =>
              onDesignChange({
                ...design,
                paperSize: {
                  ...design.paperSize,
                  widthMm: Math.max(100, Math.min(400, Number(e.target.value) || 210)),
                },
              })
            }
            className="w-20 min-h-[44px] sm:min-h-[32px] sm:w-16 rounded-md border border-[var(--border-strong)] bg-[var(--bg-tile)] px-2 py-1 text-[16px] sm:text-[12px]"
          />
          <span className="text-[var(--ink-muted)]">&times;</span>
          <input
            type="number"
            aria-label={t('editor.paperHeightAria')}
            min={140}
            max={500}
            value={design.paperSize.heightMm}
            onChange={(e) =>
              onDesignChange({
                ...design,
                paperSize: {
                  ...design.paperSize,
                  heightMm: Math.max(140, Math.min(500, Number(e.target.value) || 297)),
                },
              })
            }
            className="w-20 min-h-[44px] sm:min-h-[32px] sm:w-16 rounded-md border border-[var(--border-strong)] bg-[var(--bg-tile)] px-2 py-1 text-[16px] sm:text-[12px]"
          />
          <span className="text-[var(--ink-muted)]">mm</span>
        </div>
      )}

      <Select
        label={t('editor.documentLanguage')}
        value={design.documentLocale ?? 'en'}
        onChange={(e) =>
          onDesignChange({
            ...design,
            documentLocale: e.target.value as AppLocale,
          })
        }
        className="min-h-[44px] sm:min-h-[32px] text-[16px] sm:text-[12px]"
        options={SUPPORTED_LOCALES.map((loc) => ({
          value: loc,
          label: `${LOCALE_META[loc].code} · ${LOCALE_META[loc].nativeName}`,
        }))}
      />

      <div className="space-y-2 border-t border-[var(--border-hairline)] pt-2">
        <Switch
          checked={showMarginGuides}
          onCheckedChange={onToggleMarginGuides}
          label={t('editor.marginsToggle')}
        />
        <Switch
          checked={design.atsFriendlyMode}
          onCheckedChange={(checked) =>
            onDesignChange({ ...design, atsFriendlyMode: checked })
          }
          label={t('editor.atsModeToggle')}
        />
        <Switch
          checked={design.showSourceBadges}
          onCheckedChange={(checked) =>
            onDesignChange({ ...design, showSourceBadges: checked })
          }
          label={t('editor.sourcesToggle')}
        />
      </div>
    </div>
  );
}
