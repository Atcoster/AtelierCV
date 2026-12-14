import { Card, Select, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVIconConfig, CVVisibilityConfig } from '@/types';

export interface StyleDecorationsCardProps {
  icons: CVIconConfig | undefined;
  visibility: CVVisibilityConfig;
  onUpdateIcons: (patch: Partial<CVIconConfig>) => void;
  onUpdateVisibility: (patch: Partial<CVVisibilityConfig>) => void;
}

/**
 * Skill/language meter displays, bullet markers, and section divider style controls.
 */
export function StyleDecorationsCard({
  icons,
  visibility,
  onUpdateIcons,
  onUpdateVisibility,
}: StyleDecorationsCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tray" padding="sm" className="space-y-3">
      <div>
        <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
          {t('editor.decorationsTitle')}
        </p>
        <p className="text-[11.5px] text-[var(--ink-muted)]">
          {t('editor.decorationsSubtitle')}
        </p>
      </div>

      <Switch
        checked={visibility.showDecorations}
        onCheckedChange={(showDecorations) =>
          onUpdateVisibility({ showDecorations })
        }
        label={t('editor.showDecorations')}
      />

      <Select
        label={t('editor.skillDisplay')}
        value={icons?.skillStyle ?? 'auto'}
        onChange={(e) =>
          onUpdateIcons({ skillStyle: e.target.value as CVIconConfig['skillStyle'] })
        }
        options={[
          { value: 'auto', label: t('editor.styleTemplateDefault') },
          { value: 'knob-slider', label: t('editor.skillStyleKnob') },
          { value: 'dot-meter', label: t('editor.skillStyleDots') },
          { value: 'competence-bars', label: t('editor.skillStyleBars') },
          { value: 'subtle-pills', label: t('editor.skillStylePills') },
          { value: 'compact-grid', label: t('editor.skillStyleGrid') },
          { value: 'inline-comma', label: t('editor.skillStyleInline') },
        ]}
      />

      <Switch
        checked={visibility.showSkillMeters}
        onCheckedChange={(showSkillMeters) =>
          onUpdateVisibility({ showSkillMeters })
        }
        label={t('editor.showSkillMeters')}
      />

      <Select
        label={t('editor.languageDisplay')}
        value={icons?.languageStyle ?? 'auto'}
        onChange={(e) =>
          onUpdateIcons({
            languageStyle: e.target.value as CVIconConfig['languageStyle'],
          })
        }
        options={[
          { value: 'auto', label: t('editor.styleTemplateDefault') },
          { value: 'rings', label: t('editor.langStyleRings') },
          { value: 'bars', label: t('editor.skillStyleBars') },
          { value: 'dots', label: t('editor.langStyleDots') },
          { value: 'pills', label: t('editor.skillStylePills') },
          { value: 'inline', label: t('editor.skillStyleInline') },
        ]}
      />

      <Switch
        checked={visibility.showLanguageMeters}
        onCheckedChange={(showLanguageMeters) =>
          onUpdateVisibility({ showLanguageMeters })
        }
        label={t('editor.showLanguageMeters')}
      />

      <div className="grid grid-cols-1 @[320px]:grid-cols-2 gap-2.5">
        <Select
          label={t('editor.bulletMarker')}
          value={icons?.bulletStyle ?? 'auto'}
          onChange={(e) =>
            onUpdateIcons({
              bulletStyle: e.target.value as CVIconConfig['bulletStyle'],
            })
          }
          options={[
            { value: 'auto', label: t('editor.styleDefault') },
            { value: 'disc', label: t('editor.bulletDisc') },
            { value: 'dash', label: t('editor.bulletDash') },
            { value: 'square', label: t('editor.bulletSquare') },
            { value: 'chevron', label: t('editor.bulletChevron') },
            { value: 'check', label: t('editor.bulletCheck') },
          ]}
        />
        <Select
          label={t('editor.sectionDivider')}
          value={icons?.dividerStyle ?? 'auto'}
          onChange={(e) =>
            onUpdateIcons({
              dividerStyle: e.target.value as CVIconConfig['dividerStyle'],
            })
          }
          options={[
            { value: 'auto', label: t('editor.styleDefault') },
            { value: 'hairline', label: t('editor.divHairline') },
            { value: 'double-rule', label: t('editor.divDouble') },
            { value: 'accent-pip', label: t('editor.divPip') },
            { value: 'accent-bar', label: t('editor.divBar') },
            { value: 'clean-space', label: t('editor.divSpace') },
          ]}
        />
      </div>
    </Card>
  );
}
