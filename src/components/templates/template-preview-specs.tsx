import { Camera, Layers } from 'lucide-react';
import type { CVDesignConfig, TemplateMetadata } from '@/types';
import { Badge } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  CATEGORY_MESSAGE_KEY,
  getLocalizedBlueprint,
  getTemplateGalleryCopy,
} from './template-i18n';
import { AtsBadge, isPremiumTemplate } from './template-shared';

export function TemplatePreviewSpecs({
  template,
  nextTypography,
}: {
  template: TemplateMetadata;
  nextTypography: CVDesignConfig['typography'];
}) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);
  const isPremium = isPremiumTemplate(template);

  return (
    <>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
          {copy.tierCompatHeading}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {isPremium && (
            <Badge tone="accent" className="gap-1">
              <Layers className="h-3 w-3" aria-hidden="true" />
              {t('templates.categoryPremium')}
            </Badge>
          )}
          <Badge tone="neutral">{t(CATEGORY_MESSAGE_KEY[template.category])}</Badge>
          <AtsBadge compatibility={template.atsCompatibility} />
        </div>
      </div>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
          {copy.structureTypeHeading}
        </p>
        <dl className="mt-2 space-y-1.5 text-[12.5px]">
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-muted)] shrink-0">{copy.blueprintLabel}</dt>
            <dd className="font-medium text-[var(--ink-primary)] truncate text-right">
              {getLocalizedBlueprint(template.blueprint, locale)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-muted)] shrink-0">{copy.columnsLabel}</dt>
            <dd className="font-medium tabular-nums text-[var(--ink-primary)]">
              {template.defaultDesign.layout.columns}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-muted)] shrink-0">{copy.headingsLabel}</dt>
            <dd className="font-medium text-[var(--ink-primary)] truncate text-right">
              {nextTypography.headingFont}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-muted)] shrink-0">{copy.bodyLabel}</dt>
            <dd className="font-medium text-[var(--ink-primary)] truncate text-right">
              {nextTypography.bodyFont}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[var(--ink-muted)] shrink-0">{copy.portraitLabel}</dt>
            <dd className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)]">
              <Camera className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
              {!template.defaultDesign.atsFriendlyMode &&
              template.supportsPhoto &&
              template.recommendedPhotoFrame !== 'none'
                ? copy.supportedLabel
                : copy.textOnlyLabel}
            </dd>
          </div>
        </dl>
      </div>
    </>
  );
}
