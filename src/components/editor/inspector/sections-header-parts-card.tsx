import { Card, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVVisibilityConfig } from '@/types';
import { HEADER_VISIBILITY_FIELDS } from './inspector-constants';

export interface SectionsHeaderPartsCardProps {
  visibility: CVVisibilityConfig;
  onUpdateVisibility: (patch: Partial<CVVisibilityConfig>) => void;
}

/**
 * Header & contact field visibility toggles card inside the sections inspector tab.
 */
export function SectionsHeaderPartsCard({
  visibility,
  onUpdateVisibility,
}: SectionsHeaderPartsCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tray" padding="sm" className="space-y-2.5">
      <div>
        <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
          {t('editor.headerPartsTitle')}
        </h3>
        <p className="text-[11.5px] text-[var(--ink-secondary)]">
          {t('editor.headerPartsSubtitle')}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {HEADER_VISIBILITY_FIELDS.map((field) => {
          const label = t(field.labelKey);
          return (
            <div
              key={field.key}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2.5 py-2"
            >
              <span className="text-[12.5px] font-medium text-[var(--ink-primary)]">
                {label}
              </span>
              <Switch
                checked={visibility[field.key]}
                onCheckedChange={(val) => onUpdateVisibility({ [field.key]: val })}
                aria-label={t('editor.toggleItemAria', { label })}
              />
            </div>
          );
        })}
      </div>
    </Card>
  );
}
