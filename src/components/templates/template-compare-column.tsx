import { ArrowUpRight, Layers, X } from 'lucide-react';
import type { CareerProfile, TemplateMetadata } from '@/types';
import { Badge, Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ScaledCVPreview } from './scaled-cv-preview';
import {
  CATEGORY_MESSAGE_KEY,
  getLocalizedBlueprint,
  getLocalizedJobRole,
  getLocalizedPhotoFrame,
  getTemplateGalleryCopy,
} from './template-i18n';
import { AtsBadge, DualToneDot, isPremiumTemplate } from './template-shared';

export interface TemplateCompareColumnProps {
  template: TemplateMetadata;
  previewProfile: CareerProfile;
  onRemoveFromCompare: (templateId: string) => void;
  onUseTemplate: (template: TemplateMetadata) => void;
}

export function TemplateCompareColumn({
  template,
  previewProfile,
  onRemoveFromCompare,
  onUseTemplate,
}: TemplateCompareColumnProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);
  const isPremium = isPremiumTemplate(template);
  const fontPairText = `${template.defaultDesign.typography.headingFont} / ${template.defaultDesign.typography.bodyFont}`;

  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-tile)] px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="truncate font-display text-[16px] font-semibold text-[var(--ink-primary)]">
              {template.name}
            </h3>
            {isPremium && (
              <Badge tone="accent" className="gap-1 shrink-0">
                <Layers className="h-3 w-3" aria-hidden="true" />
                {t('templates.categoryPremium')}
              </Badge>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
            <DualToneDot
              primary={template.defaultDesign.colors.primary}
              accent={template.defaultDesign.colors.accent}
            />
            <p className="truncate text-[11.5px] text-[var(--ink-muted)]">
              {t(CATEGORY_MESSAGE_KEY[template.category])} ·{' '}
              {getLocalizedBlueprint(template.blueprint, locale)}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label={t('templates.removeCompareAria', { name: template.name })}
          onClick={() => onRemoveFromCompare(template.id)}
          className="inline-flex h-11 w-11 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] transition-colors duration-150 hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="min-w-0 overflow-hidden p-3 bg-[var(--bg-desk)]/65 [[data-theme=dark]_&]:bg-[var(--bg-desk)] border-b border-[var(--border-hairline)]">
        <ScaledCVPreview
          profile={previewProfile}
          design={{ ...template.defaultDesign, documentLocale: locale }}
          className="ring-1 ring-black/10 [[data-theme=dark]_&]:ring-white/10 shadow-[0_3px_12px_rgba(24,22,19,0.1)]"
        />
      </div>

      <dl className="flex-1 min-w-0 space-y-2 p-3.5 text-[12.5px]">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <dt className="text-[var(--ink-muted)] shrink-0">{copy.atsTierLabel}</dt>
          <dd className="shrink-0">
            <AtsBadge compatibility={template.atsCompatibility} />
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <dt className="text-[var(--ink-muted)] shrink-0">{copy.columnsLabel}</dt>
          <dd className="font-medium tabular-nums text-right shrink-0">
            {template.defaultDesign.layout.columns === 2
              ? `2 (${template.defaultDesign.layout.columnWidth.mainPercent}/${template.defaultDesign.layout.columnWidth.sidebarPercent})`
              : '1'}
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <dt className="text-[var(--ink-muted)] shrink-0">{copy.fontsLabel}</dt>
          <dd className="min-w-0 truncate font-medium text-right" title={fontPairText}>
            {fontPairText}
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <dt className="text-[var(--ink-muted)] shrink-0">{copy.photoSupportLabel}</dt>
          <dd className="min-w-0 truncate font-medium text-right">
            {template.supportsPhoto
              ? getLocalizedPhotoFrame(template.recommendedPhotoFrame, locale)
              : copy.textOnlyLabel}
          </dd>
        </div>
        <div className="pt-1">
          <dt className="text-[var(--ink-muted)] mb-1">{copy.rolesIndustriesLabel}</dt>
          <dd className="flex flex-wrap gap-1">
            {(template.jobRoles?.length ? template.jobRoles : template.industries)
              .slice(0, 3)
              .map((ind) => (
                <span
                  key={ind}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-1.5 py-0.5 text-[11px]"
                >
                  {getLocalizedJobRole(ind, locale)}
                </span>
              ))}
          </dd>
        </div>
      </dl>

      <div className="p-3 border-t border-[var(--border-hairline)] bg-[var(--bg-tile)]">
        <Button
          variant="primary"
          size="sm"
          className="w-full"
          onClick={() => onUseTemplate(template)}
          rightIcon={<ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
        >
          <span className="truncate">
            {copy.useNamedTemplate.replace('{name}', template.name)}
          </span>
        </Button>
      </div>
    </div>
  );
}
