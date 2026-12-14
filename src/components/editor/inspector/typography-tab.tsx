import { Select, Slider } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVTypographyConfig } from '@/types';
import { FONT_OPTIONS } from './inspector-constants';
import { TypographyFontPairings } from './typography-font-pairings';

export interface TypographyTabProps {
  typography: CVTypographyConfig;
  onUpdateTypography: (patch: Partial<CVTypographyConfig>) => void;
}

const TYPOGRAPHY_SLIDERS: Array<{
  key: 'fontSizePt' | 'headingScale' | 'lineHeight' | 'letterSpacingEm' | 'headingLetterSpacingEm';
  labelKey: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: 'fontSizePt', labelKey: 'editor.baseFontSize', unit: ' pt', min: 8, max: 13, step: 0.5 },
  { key: 'headingScale', labelKey: 'editor.headingScale', unit: 'x', min: 1.1, max: 2.2, step: 0.05 },
  { key: 'lineHeight', labelKey: 'editor.lineHeight', min: 1.1, max: 1.8, step: 0.05 },
  { key: 'letterSpacingEm', labelKey: 'editor.bodyLetterSpacing', unit: ' em', min: -0.04, max: 0.12, step: 0.01 },
  { key: 'headingLetterSpacingEm', labelKey: 'editor.headingLetterSpacing', unit: ' em', min: -0.04, max: 0.16, step: 0.01 },
];

/**
 * Typography controls: curated font pairings, families, scale sliders, weights, and casing.
 */
export function TypographyTab({
  typography,
  onUpdateTypography,
}: TypographyTabProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <TypographyFontPairings
        headingFont={typography.headingFont}
        bodyFont={typography.bodyFont}
        onSelectPairing={onUpdateTypography}
      />

      <Select
        label={t('editor.headingFont')}
        value={typography.headingFont}
        onChange={(e) => onUpdateTypography({ headingFont: e.target.value })}
        options={FONT_OPTIONS}
      />
      <Select
        label={t('editor.bodyFont')}
        value={typography.bodyFont}
        onChange={(e) => onUpdateTypography({ bodyFont: e.target.value })}
        options={FONT_OPTIONS}
      />
      <Select
        label={t('editor.monoFont')}
        value={typography.monoFont}
        onChange={(e) => onUpdateTypography({ monoFont: e.target.value })}
        options={FONT_OPTIONS}
      />

      {TYPOGRAPHY_SLIDERS.map((s) => (
        <Slider
          key={s.key}
          label={t(s.labelKey)}
          unit={s.unit}
          min={s.min}
          max={s.max}
          step={s.step}
          value={typography[s.key]}
          onChange={(val) => onUpdateTypography({ [s.key]: val })}
        />
      ))}

      <div className="grid grid-cols-1 @[320px]:grid-cols-2 gap-2.5">
        <Select
          label={t('editor.headingWeight')}
          value={String(typography.fontWeight.heading)}
          onChange={(e) =>
            onUpdateTypography({
              fontWeight: {
                ...typography.fontWeight,
                heading: Number(e.target.value) as 500 | 600 | 700,
              },
            })
          }
          options={[
            { value: '500', label: t('editor.weightMedium') },
            { value: '600', label: t('editor.weightSemibold') },
            { value: '700', label: t('editor.weightBold') },
          ]}
        />
        <Select
          label={t('editor.bodyWeight')}
          value={String(typography.fontWeight.body)}
          onChange={(e) =>
            onUpdateTypography({
              fontWeight: {
                ...typography.fontWeight,
                body: Number(e.target.value) as 400 | 500,
              },
            })
          }
          options={[
            { value: '400', label: t('editor.weightRegular') },
            { value: '500', label: t('editor.weightMedium') },
          ]}
        />
      </div>

      <Select
        label={t('editor.bodyAlignment')}
        value={typography.alignment}
        onChange={(e) =>
          onUpdateTypography({
            alignment: e.target.value as CVTypographyConfig['alignment'],
          })
        }
        options={[
          { value: 'left', label: t('editor.alignLeft') },
          { value: 'center', label: t('editor.alignCenter') },
          { value: 'justify', label: t('editor.alignJustify') },
        ]}
      />

      <div className="grid grid-cols-1 @[320px]:grid-cols-2 gap-2.5">
        <Select
          label={t('editor.bodyCase')}
          value={typography.textTransform}
          onChange={(e) =>
            onUpdateTypography({
              textTransform: e.target.value as CVTypographyConfig['textTransform'],
            })
          }
          options={[
            { value: 'none', label: t('editor.caseNormal') },
            { value: 'capitalize', label: t('editor.caseCapitalize') },
            { value: 'uppercase', label: t('editor.caseUppercase') },
          ]}
        />
        <Select
          label={t('editor.sectionHeadingsCase')}
          value={typography.sectionHeadingTransform}
          onChange={(e) =>
            onUpdateTypography({
              sectionHeadingTransform: e.target
                .value as CVTypographyConfig['sectionHeadingTransform'],
            })
          }
          options={[
            { value: 'uppercase', label: t('editor.caseUppercase') },
            { value: 'capitalize', label: t('editor.caseCapitalize') },
            { value: 'none', label: t('editor.caseSentence') },
          ]}
        />
      </div>
    </div>
  );
}
