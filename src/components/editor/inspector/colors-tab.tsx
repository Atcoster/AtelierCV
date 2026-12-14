import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import {
  applyPaletteToDesignColors,
  CV_COLOR_PALETTE_GROUPS,
  getColorPaletteById,
  isDarkBackgroundColor,
  type CVColorPaletteGroup,
} from '@/lib/templates';
import type { CVDesignConfig, JobAnalysis } from '@/types';
import { getLocalizedPaletteName } from '@/components/templates/template-i18n';
import { EDITORIAL_PALETTES } from '../types';
import { ColorTokensList } from './color-tokens-list';
import { CompanyPaletteCard } from './company-palette-card';
import { PALETTE_GROUP_LABEL_KEYS } from './inspector-constants';

export interface ColorsTabProps {
  colors: CVDesignConfig['colors'];
  jobAnalysis: JobAnalysis | null;
  onUpdateColors: (patch: Partial<CVDesignConfig['colors']>) => void;
}

/**
 * Color inspector tab with company palette, curated editorial swatches, and individual token pickers.
 */
export function ColorsTab({ colors, jobAnalysis, onUpdateColors }: ColorsTabProps) {
  const { locale, t } = useI18n();
  const [paletteGroup, setPaletteGroup] = React.useState<'all' | CVColorPaletteGroup>('all');

  const isDarkCanvas = isDarkBackgroundColor(colors.background);
  const activeEditorialPalette = React.useMemo(() => {
    const curPrimary = colors.primary.toUpperCase();
    const curAccent = colors.accent.toUpperCase();
    return (
      EDITORIAL_PALETTES.find((pal) => {
        if (!isDarkCanvas) {
          return (
            pal.colors.primary.toUpperCase() === curPrimary &&
            pal.colors.accent.toUpperCase() === curAccent
          );
        }
        const preset = getColorPaletteById(pal.id);
        if (!preset) return false;
        const adapted = applyPaletteToDesignColors(colors, preset, true);
        return (
          adapted.primary.toUpperCase() === curPrimary &&
          adapted.accent.toUpperCase() === curAccent
        );
      }) ?? null
    );
  }, [colors, isDarkCanvas]);

  const visibleEditorialPalettes =
    paletteGroup === 'all'
      ? EDITORIAL_PALETTES
      : EDITORIAL_PALETTES.filter((p) => p.group === paletteGroup);

  const handleApplyEditorialPalette = (paletteId: string) => {
    const preset = getColorPaletteById(paletteId);
    if (!preset) return;
    onUpdateColors(applyPaletteToDesignColors(colors, preset, isDarkCanvas));
  };

  return (
    <div className="space-y-4">
      <CompanyPaletteCard jobAnalysis={jobAnalysis} onUpdateColors={onUpdateColors} />

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
            {t('editor.curatedPalettesCount', { count: EDITORIAL_PALETTES.length })}
          </p>
          <span className="truncate text-[11.5px] font-medium text-[var(--ink-secondary)]">
            {activeEditorialPalette
              ? getLocalizedPaletteName(activeEditorialPalette.id, activeEditorialPalette.name, locale)
              : t('editor.customLabel')}
          </span>
        </div>

        <div
          role="group"
          aria-label={t('editor.filterPalettesAria')}
          className="flex flex-wrap gap-1"
        >
          <button
            type="button"
            aria-pressed={paletteGroup === 'all'}
            onClick={() => setPaletteGroup('all')}
            className={cn(
              'rounded-md border px-2 py-1 text-[11px] font-medium tabular-nums transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
              paletteGroup === 'all'
                ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
            )}
          >
            {t('common.all')}
          </button>
          {CV_COLOR_PALETTE_GROUPS.map((grp) => {
            const active = paletteGroup === grp.id;
            const groupLabel = t(PALETTE_GROUP_LABEL_KEYS[grp.id]);
            return (
              <button
                key={grp.id}
                type="button"
                title={groupLabel}
                aria-pressed={active}
                onClick={() => setPaletteGroup(grp.id)}
                className={cn(
                  'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
                )}
              >
                {groupLabel}
              </button>
            );
          })}
        </div>

        <div
          className={cn(
            'grid grid-cols-1 @[300px]:grid-cols-2 gap-1.5',
            paletteGroup === 'all' && 'max-h-[296px] overflow-y-auto pr-0.5',
          )}
        >
          {visibleEditorialPalettes.map((pal) => {
            const active = activeEditorialPalette?.id === pal.id;
            const localizedName = getLocalizedPaletteName(pal.id, pal.name, locale);
            return (
              <button
                key={pal.id}
                type="button"
                title={`${localizedName} (${pal.colors.primary} / ${pal.colors.accent})`}
                aria-label={t('editor.applyPaletteAria', { name: localizedName })}
                aria-pressed={active}
                onClick={() => handleApplyEditorialPalette(pal.id)}
                className={cn(
                  'rounded-xl border p-2 text-left transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] hover:border-[var(--border-strong)]',
                )}
              >
                <div className="flex items-center justify-between gap-1.5 mb-1.5">
                  <div className="flex items-center gap-1">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-4 w-4 overflow-hidden rounded-full border border-black/20"
                    >
                      <span className="h-full w-1/2" style={{ backgroundColor: pal.colors.primary }} />
                      <span className="h-full w-1/2" style={{ backgroundColor: pal.colors.accent }} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: pal.colors.surface }}
                    />
                  </div>
                  {active && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
                  )}
                </div>
                <span className="block truncate text-[12px] font-semibold text-[var(--ink-primary)]">
                  {localizedName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ColorTokensList colors={colors} onUpdateColors={onUpdateColors} />
    </div>
  );
}
