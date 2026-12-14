import * as React from 'react';
import {
  CV_COLOR_PALETTE_GROUPS,
  CV_COLOR_PALETTES,
  type CVColorPaletteGroup,
  type CVColorPalettePreset,
} from '@/lib/templates';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { ColorPickerTile, PaletteSwatchButton } from './palette-picker-parts';
import {
  getLocalizedPaletteGroupFull,
  getLocalizedPaletteGroupShort,
  getLocalizedPaletteName,
} from './template-i18n';

export interface TemplatePalettePickerProps {
  paletteGroup: 'all' | CVColorPaletteGroup;
  onPaletteGroupChange: (group: 'all' | CVColorPaletteGroup) => void;
  activePaletteId: string | null;
  onSelectPalette: (palette: CVColorPalettePreset) => void;
  primaryColor: string;
  accentColor: string;
  onCustomColorChange: (field: 'primary' | 'accent', hex: string) => void;
  defaultSwatch?: {
    label: string;
    primary: string;
    accent: string;
    active: boolean;
    onSelect: () => void;
  };
  compact?: boolean;
  disabled?: boolean;
}

export function TemplatePalettePicker({
  paletteGroup,
  onPaletteGroupChange,
  activePaletteId,
  onSelectPalette,
  primaryColor,
  accentColor,
  onCustomColorChange,
  defaultSwatch,
  compact = false,
  disabled = false,
}: TemplatePalettePickerProps) {
  const { locale, t } = useI18n();
  const customPrimaryId = React.useId();
  const customAccentId = React.useId();

  const visiblePalettes =
    paletteGroup === 'all'
      ? CV_COLOR_PALETTES
      : CV_COLOR_PALETTES.filter((p) => p.group === paletteGroup);

  return (
    <>
      <div
        role="group"
        aria-label={t('templates.paletteGroups.filterAria')}
        className="flex flex-wrap gap-1"
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={paletteGroup === 'all'}
          onClick={() => onPaletteGroupChange('all')}
          className={cn(
            'rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors duration-150',
            'focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:opacity-50',
            paletteGroup === 'all'
              ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
          )}
        >
          {t('templates.paletteGroups.allCount', { count: CV_COLOR_PALETTES.length })}
        </button>
        {CV_COLOR_PALETTE_GROUPS.map((grp) => {
          const active = paletteGroup === grp.id;
          return (
            <button
              key={grp.id}
              type="button"
              disabled={disabled}
              title={getLocalizedPaletteGroupFull(grp.id, locale)}
              aria-pressed={active}
              onClick={() => onPaletteGroupChange(grp.id)}
              className={cn(
                'rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors duration-150',
                'focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:opacity-50',
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
              )}
            >
              {getLocalizedPaletteGroupShort(grp.id, locale)}
            </button>
          );
        })}
      </div>

      <div
        className={cn(
          'grid gap-1.5 pt-0.5',
          compact ? 'grid-cols-6 sm:grid-cols-8 max-h-[84px] overflow-y-auto pr-1' : 'grid-cols-5 sm:grid-cols-6',
        )}
      >
        {paletteGroup === 'all' && defaultSwatch && (
          <PaletteSwatchButton
            title={`${defaultSwatch.label} (${defaultSwatch.primary} / ${defaultSwatch.accent})`}
            ariaLabel={defaultSwatch.label}
            primary={defaultSwatch.primary}
            accent={defaultSwatch.accent}
            active={defaultSwatch.active}
            disabled={disabled}
            onClick={defaultSwatch.onSelect}
          />
        )}
        {visiblePalettes.map((pal) => {
          const localizedName = getLocalizedPaletteName(pal.id, pal.label, locale);
          return (
            <PaletteSwatchButton
              key={pal.id}
              title={`${localizedName} (${pal.primary} / ${pal.accent})`}
              ariaLabel={t('templates.paletteGroups.applyPaletteAria', { name: localizedName })}
              primary={pal.primary}
              accent={pal.accent}
              active={activePaletteId === pal.id}
              disabled={disabled}
              onClick={() => onSelectPalette(pal)}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        <ColorPickerTile
          id={customPrimaryId}
          label={t('templates.paletteGroups.primaryColorLabel')}
          ariaLabel={t('templates.paletteGroups.customPrimaryAria')}
          value={primaryColor}
          disabled={disabled}
          onChange={(hex) => onCustomColorChange('primary', hex)}
        />
        <ColorPickerTile
          id={customAccentId}
          label={t('templates.paletteGroups.accentColorLabel')}
          ariaLabel={t('templates.paletteGroups.customAccentAria')}
          value={accentColor}
          disabled={disabled}
          onChange={(hex) => onCustomColorChange('accent', hex)}
        />
      </div>
    </>
  );
}
