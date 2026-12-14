import { Palette, SlidersHorizontal } from 'lucide-react';
import type { CVColorPaletteGroup, CVColorPalettePreset } from '@/lib/templates';
import { CV_FONT_MAP, resolveCvFontFamily } from '@/lib/fonts';
import { useI18n } from '@/lib/i18n';
import { Badge, Input, Select } from '@/components/ui';
import { TemplatePalettePicker } from './palette-picker';
import type { GeneratedTemplateDraft, QuickFontPairing } from './ai-studio-helpers';

const CV_FONT_OPTIONS = Object.keys(CV_FONT_MAP).map((font) => ({
  value: font,
  label: font,
}));

export interface AiStudioTweaksPanelProps {
  draft: GeneratedTemplateDraft | null;
  templateName: string;
  onTemplateNameChange: (name: string) => void;
  paletteGroup: 'all' | CVColorPaletteGroup;
  onPaletteGroupChange: (group: 'all' | CVColorPaletteGroup) => void;
  activePalette: CVColorPalettePreset | null;
  onSelectPalette: (palette: CVColorPalettePreset) => void;
  onCustomColorChange: (field: 'primary' | 'accent', hex: string) => void;
  activeFontPairId: string;
  quickFontPairings: QuickFontPairing[];
  onFontPairChange: (pairId: string) => void;
  onSingleFontChange: (field: 'headingFont' | 'bodyFont', font: string) => void;
  busy: boolean;
}

export function AiStudioTweaksPanel({
  draft,
  templateName,
  onTemplateNameChange,
  paletteGroup,
  onPaletteGroupChange,
  activePalette,
  onSelectPalette,
  onCustomColorChange,
  activeFontPairId,
  quickFontPairings,
  onFontPairChange,
  onSingleFontChange,
  busy,
}: AiStudioTweaksPanelProps) {
  const { t } = useI18n();

  if (!draft) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-tray)]/70 p-3 space-y-1">
        <p className="text-[12.5px] font-medium text-[var(--ink-primary)]">
          {t('templates.aiStudio.localLibraryTitle')}
        </p>
        <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
          {t('templates.aiStudio.localLibraryDesc')}
        </p>
      </div>
    );
  }

  const { headingFont, bodyFont } = draft.designConfig.typography;

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          {t('templates.aiStudio.quickTweaksHeading')}
        </span>
        <Badge tone={draft.mode === 'llm' ? 'accent' : 'neutral'} className="max-w-full truncate">
          {draft.mode === 'llm'
            ? t('templates.aiStudio.aiProviderBadge', {
                provider:
                  draft.providerUsed === 'local' && draft.modelUsed
                    ? draft.modelUsed
                    : draft.providerUsed,
              })
            : t('templates.aiStudio.localEngineBadge')}
        </Badge>
      </div>

      <Input
        label={t('templates.aiStudio.templateNameLabel')}
        value={templateName}
        onChange={(e) => onTemplateNameChange(e.target.value)}
        maxLength={120}
        disabled={busy}
        placeholder={t('templates.aiStudio.templateNamePlaceholder')}
      />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--ink-primary)]">
            <Palette className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
            {t('templates.colorPaletteHeading')}
          </p>
          <span className="truncate text-[11px] font-medium text-[var(--ink-secondary)]">
            {activePalette ? activePalette.label : t('templates.paletteGroups.customLabel')}
          </span>
        </div>

        <TemplatePalettePicker
          paletteGroup={paletteGroup}
          onPaletteGroupChange={onPaletteGroupChange}
          activePaletteId={activePalette?.id ?? null}
          onSelectPalette={onSelectPalette}
          primaryColor={draft.designConfig.colors.primary}
          accentColor={draft.designConfig.colors.accent}
          onCustomColorChange={onCustomColorChange}
          compact
          disabled={busy}
        />
      </div>

      <div className="space-y-2">
        <Select
          label={t('templates.fontPairingHeading')}
          value={activeFontPairId}
          disabled={busy}
          onChange={(e) => onFontPairChange(e.target.value)}
          options={[
            ...(activeFontPairId === 'custom'
              ? [
                  {
                    value: 'custom',
                    label: `${headingFont} + ${bodyFont}`,
                  },
                ]
              : []),
            ...quickFontPairings.map((pair) => ({
              value: pair.id,
              label: pair.label,
            })),
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Select
            label={t('editor.headingFont')}
            value={headingFont}
            disabled={busy}
            onChange={(e) => onSingleFontChange('headingFont', e.target.value)}
            options={CV_FONT_OPTIONS}
          />
          <Select
            label={t('editor.bodyFont')}
            value={bodyFont}
            disabled={busy}
            onChange={(e) => onSingleFontChange('bodyFont', e.target.value)}
            options={CV_FONT_OPTIONS}
          />
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0">
          <span className="min-w-0 truncate text-[12px] text-[var(--ink-secondary)]">
            <span
              className="text-[13px] font-semibold text-[var(--ink-primary)]"
              style={{ fontFamily: resolveCvFontFamily(headingFont) }}
            >
              Aa Bb ·{' '}
            </span>
            <span style={{ fontFamily: resolveCvFontFamily(bodyFont) }}>
              {headingFont} / {bodyFont}
            </span>
          </span>
          <span
            className="shrink-0 text-[11.5px] font-medium text-[var(--ink-muted)]"
            style={{ fontFamily: resolveCvFontFamily(bodyFont) }}
          >
            {t('templates.aiStudio.fontSpecimenLabel')}
          </span>
        </div>
      </div>
    </div>
  );
}
