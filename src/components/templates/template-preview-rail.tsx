import { RotateCcw } from 'lucide-react';
import type { CVDesignConfig, TemplateMetadata } from '@/types';
import type { CVColorPaletteGroup, CVColorPalettePreset } from '@/lib/templates';
import { Select, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { TemplatePalettePicker } from './palette-picker';
import { getLocalizedJobRole, getTemplateGalleryCopy } from './template-i18n';
import { PREVIEW_FONT_PAIRINGS } from './template-preview-helpers';
import { TemplatePreviewSpecs } from './template-preview-specs';

export interface TemplatePreviewRailProps {
  template: TemplateMetadata;
  nextColors: CVDesignConfig['colors'];
  nextTypography: CVDesignConfig['typography'];
  paletteId: string;
  paletteGroup: 'all' | CVColorPaletteGroup;
  onPaletteGroupChange: (group: 'all' | CVColorPaletteGroup) => void;
  hasCustomColorOverride: boolean;
  activePaletteLabel: string;
  onSelectDefaultPalette: () => void;
  onSelectPalette: (palette: CVColorPalettePreset) => void;
  onCustomColorChange: (field: 'primary' | 'accent', hex: string) => void;
  fontPairId: string;
  onFontPairChange: (id: string) => void;
  showLiveStyling: boolean;
  hasTemplateIcons: boolean;
  hasTemplatePortrait: boolean;
  previewIcons: boolean;
  onPreviewIconsChange: (val: boolean) => void;
  previewPhoto: boolean;
  onPreviewPhotoChange: (val: boolean) => void;
}

export function TemplatePreviewRail({
  template,
  nextColors,
  nextTypography,
  paletteId,
  paletteGroup,
  onPaletteGroupChange,
  hasCustomColorOverride,
  activePaletteLabel,
  onSelectDefaultPalette,
  onSelectPalette,
  onCustomColorChange,
  fontPairId,
  onFontPairChange,
  showLiveStyling,
  hasTemplateIcons,
  hasTemplatePortrait,
  previewIcons,
  onPreviewIconsChange,
  previewPhoto,
  onPreviewPhotoChange,
}: TemplatePreviewRailProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  return (
    <div className="min-w-0 space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 text-[13px]">
      <TemplatePreviewSpecs template={template} nextTypography={nextTypography} />

      <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
            {copy.colorPaletteHeading}
          </p>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="truncate text-[11.5px] font-medium text-[var(--ink-primary)]">
              {activePaletteLabel}
            </span>
            {(paletteId !== 'default' || hasCustomColorOverride) && (
              <button
                type="button"
                data-touch-compact=""
                onClick={onSelectDefaultPalette}
                aria-label={t('templates.paletteGroups.resetToDefaultAria', {
                  name: copy.templateDefault,
                })}
                title={copy.templateDefault}
                className="inline-flex h-9 w-9 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded border border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <TemplatePalettePicker
          paletteGroup={paletteGroup}
          onPaletteGroupChange={onPaletteGroupChange}
          activePaletteId={hasCustomColorOverride || paletteId === 'default' ? null : paletteId}
          onSelectPalette={onSelectPalette}
          primaryColor={nextColors.primary}
          accentColor={nextColors.accent}
          onCustomColorChange={onCustomColorChange}
          defaultSwatch={{
            label: copy.templateDefault,
            primary: template.defaultDesign.colors.primary,
            accent: template.defaultDesign.colors.accent,
            active: paletteId === 'default' && !hasCustomColorOverride,
            onSelect: onSelectDefaultPalette,
          }}
        />
      </div>

      <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
        <Select
          label={copy.fontPairingHeading}
          value={fontPairId}
          onChange={(e) => onFontPairChange(e.target.value)}
          options={PREVIEW_FONT_PAIRINGS.map((fp) => ({
            value: fp.id,
            label: fp.id === 'default' ? copy.templateDefault : fp.label,
          }))}
        />
      </div>

      {showLiveStyling && (
        <div className="space-y-2.5 pt-1 border-t border-[var(--border-hairline)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
            {copy.liveStylingHeading}
          </p>
          {hasTemplateIcons && (
            <Switch
              checked={previewIcons}
              onCheckedChange={onPreviewIconsChange}
              label={copy.showIconsLabel}
            />
          )}
          {hasTemplatePortrait && (
            <Switch
              checked={previewPhoto}
              onCheckedChange={onPreviewPhotoChange}
              label={copy.showPortraitLabel}
            />
          )}
        </div>
      )}

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
          {copy.bestSuitedForHeading}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(template.jobRoles?.length ? template.jobRoles : template.industries).map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-0.5 text-[11.5px] text-[var(--ink-secondary)]"
            >
              {getLocalizedJobRole(tag, locale)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
