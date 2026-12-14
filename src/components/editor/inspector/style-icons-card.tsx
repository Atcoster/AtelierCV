import { Card, Select, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVIconConfig } from '@/types';

export interface StyleIconsCardProps {
  icons: CVIconConfig | undefined;
  onUpdateIcons: (patch: Partial<CVIconConfig>) => void;
}

/**
 * Contact & section icon toggles and icon badge style controls.
 */
export function StyleIconsCard({ icons, onUpdateIcons }: StyleIconsCardProps) {
  const { t } = useI18n();
  const hasAnyIcons = Boolean(
    icons?.showContactIcons ||
      icons?.showSectionIcons ||
      (icons?.style && icons.style !== 'none'),
  );

  return (
    <Card surface="tray" padding="sm" className="space-y-3">
      <div>
        <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
          {t('editor.iconsTitle')}
        </p>
        <p className="text-[11.5px] text-[var(--ink-muted)]">
          {t('editor.iconsSubtitle')}
        </p>
      </div>

      <Switch
        checked={hasAnyIcons}
        onCheckedChange={(enabled) =>
          onUpdateIcons({
            style: enabled
              ? !icons?.style || icons.style === 'none'
                ? 'minimal'
                : icons.style
              : 'none',
            showContactIcons: enabled,
            showSectionIcons: enabled,
          })
        }
        label={t('editor.toggleAllIcons')}
      />

      <Switch
        checked={Boolean(icons?.showContactIcons)}
        onCheckedChange={(showContactIcons) =>
          onUpdateIcons({
            showContactIcons,
            style:
              showContactIcons && (!icons?.style || icons.style === 'none')
                ? 'minimal'
                : icons?.style ?? 'none',
          })
        }
        label={t('editor.contactIcons')}
      />

      <Switch
        checked={Boolean(icons?.showSectionIcons)}
        onCheckedChange={(showSectionIcons) =>
          onUpdateIcons({
            showSectionIcons,
            style:
              showSectionIcons && (!icons?.style || icons.style === 'none')
                ? 'filled-badge'
                : icons?.style ?? 'none',
          })
        }
        label={t('editor.sectionHeadingIcons')}
      />

      <Select
        label={t('editor.iconBadgeStyle')}
        value={icons?.style ?? 'none'}
        onChange={(e) => {
          const style = e.target.value as CVIconConfig['style'];
          if (style === 'none') {
            onUpdateIcons({
              style,
              showContactIcons: false,
              showSectionIcons: false,
            });
          } else {
            const wasNone = !icons?.style || icons.style === 'none';
            onUpdateIcons({
              style,
              showContactIcons:
                wasNone && !icons?.showContactIcons && !icons?.showSectionIcons
                  ? true
                  : icons?.showContactIcons ?? true,
              showSectionIcons:
                wasNone && !icons?.showContactIcons && !icons?.showSectionIcons
                  ? true
                  : icons?.showSectionIcons ?? false,
            });
          }
        }}
        options={[
          { value: 'none', label: t('common.none') },
          { value: 'minimal', label: t('editor.iconStyleMinimal') },
          { value: 'filled-badge', label: t('editor.iconStyleFilled') },
          { value: 'solid-accent', label: t('editor.iconStyleSolid') },
        ]}
      />
    </Card>
  );
}
