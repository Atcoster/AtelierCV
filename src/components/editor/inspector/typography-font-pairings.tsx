import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { CVTypographyConfig } from '@/types';
import { FONT_PAIRING_PRESETS } from '../types';
import { FONT_PAIR_KEYS } from './inspector-constants';

export interface TypographyFontPairingsProps {
  headingFont: string;
  bodyFont: string;
  onSelectPairing: (patch: Partial<CVTypographyConfig>) => void;
}

/**
 * Curated font pairing presets grid inside the typography inspector tab.
 */
export function TypographyFontPairings({
  headingFont,
  bodyFont,
  onSelectPairing,
}: TypographyFontPairingsProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-2">
      <p className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
        {t('editor.curatedFontPairings')}
      </p>
      <div className="grid grid-cols-1 @[300px]:grid-cols-2 gap-1.5">
        {FONT_PAIRING_PRESETS.map((pair) => {
          const active =
            headingFont === pair.headingFont && bodyFont === pair.bodyFont;
          return (
            <button
              key={pair.id}
              type="button"
              onClick={() =>
                onSelectPairing({
                  headingFont: pair.headingFont,
                  bodyFont: pair.bodyFont,
                  monoFont: pair.monoFont,
                })
              }
              className={cn(
                'rounded-lg border p-2 text-left transition-colors duration-150',
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] hover:border-[var(--border-strong)]',
              )}
            >
              <span className="block text-[12px] font-semibold text-[var(--ink-primary)]">
                {FONT_PAIR_KEYS[pair.id] ? t(FONT_PAIR_KEYS[pair.id]!) : pair.name}
              </span>
              <span className="block text-[11px] text-[var(--ink-secondary)] truncate">
                {pair.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
