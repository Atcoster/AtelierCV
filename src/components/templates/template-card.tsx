import * as React from 'react';
import { Camera, Layers, Star } from 'lucide-react';
import type { CareerProfile, CVDesignConfig, TemplateMetadata } from '@/types';
import { Badge, Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { ScaledCVPreview } from './scaled-cv-preview';
import { TemplateCardActions } from './template-card-actions';
import { TemplateCardSwatches } from './template-card-swatches';
import {
  CATEGORY_MESSAGE_KEY,
  getLocalizedBlueprint,
  getLocalizedJobRole,
  getLocalizedTemplateTagline,
  getTemplateGalleryCopy,
} from './template-i18n';
import { AtsBadge, isPremiumTemplate } from './template-shared';

export interface TemplateCardProps {
  template: TemplateMetadata;
  previewProfile: CareerProfile;
  isFavorite: boolean;
  isCompared: boolean;
  compareDisabled: boolean;
  onToggleFavorite: (templateId: string) => void;
  onToggleCompare: (templateId: string) => void;
  onPreview: (template: TemplateMetadata) => void;
  onUseTemplate: (template: TemplateMetadata, customDesign?: CVDesignConfig) => void;
}

export const TemplateCard = React.memo(function TemplateCard({
  template,
  previewProfile,
  isFavorite,
  isCompared,
  compareDisabled,
  onToggleFavorite,
  onToggleCompare,
  onPreview,
  onUseTemplate,
}: TemplateCardProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);
  const isPremium = isPremiumTemplate(template);
  const [accentOverride, setAccentOverride] = React.useState<string | null>(null);
  const previewDesign = React.useMemo(
    () => ({
      ...template.defaultDesign,
      colors: accentOverride
        ? {
            ...template.defaultDesign.colors,
            primary: accentOverride,
            accent: accentOverride,
          }
        : template.defaultDesign.colors,
      documentLocale: locale,
    }),
    [template.defaultDesign, accentOverride, locale],
  );

  return (
    <Card
      surface="tile"
      padding="none"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '320px 440px' }}
      className={cn(
        'group flex min-w-0 flex-col overflow-hidden border-[var(--border-hairline)] transition-colors duration-150',
        isCompared
          ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
          : 'hover:border-[var(--border-strong)]',
      )}
    >
      {/* Miniature Live Document Specimen */}
      <div className="min-w-0 bg-[var(--bg-tray)] p-2.5 border-b border-[var(--border-hairline)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {isPremium && (
              <Badge tone="accent" className="gap-1">
                <Layers className="h-3 w-3" aria-hidden="true" />
                {t('templates.categoryPremium')}
              </Badge>
            )}
            <AtsBadge compatibility={template.atsCompatibility} />
          </div>

          <button
            type="button"
            aria-label={
              isFavorite
                ? t('templates.removeFavoriteAria', { name: template.name })
                : t('templates.saveFavoriteAria', { name: template.name })
            }
            aria-pressed={isFavorite}
            onClick={() => onToggleFavorite(template.id)}
            className={cn(
              'inline-flex min-h-[44px] min-w-[44px] sm:min-h-[30px] sm:min-w-[30px] sm:h-[30px] sm:w-[30px] items-center justify-center rounded-full border shrink-0',
              'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
              isFavorite
                ? 'border-[var(--semantic-warning)]/40 bg-[var(--bg-elevated)] text-[var(--semantic-warning)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
            )}
          >
            <Star
              className={cn('h-4 w-4', isFavorite && 'fill-current')}
              aria-hidden="true"
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onPreview(template)}
          aria-label={`${t('templates.previewTemplate')} ${template.name}`}
          className="block w-full min-w-0 overflow-hidden rounded-lg text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <ScaledCVPreview
            profile={previewProfile}
            design={previewDesign}
            className="border-[var(--border-hairline)] ring-1 ring-black/10 [[data-theme=dark]_&]:ring-white/10 shadow-[0_3px_10px_rgba(19,28,24,0.09)]"
          />
        </button>

        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <TemplateCardSwatches
              defaultPrimary={template.defaultDesign.colors.primary}
              selectedColor={accentOverride}
              onSelectColor={setAccentOverride}
            />
            <span className="text-[12px] font-medium text-[var(--ink-muted)] tabular-nums truncate">
              {getLocalizedBlueprint(template.blueprint, locale)} · {template.defaultDesign.typography.headingFont}
            </span>
          </div>
          {template.supportsPhoto && (
            <span
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ink-secondary)] shrink-0"
              title={copy.photoTooltip}
            >
              <Camera className="h-3 w-3" aria-hidden="true" />
              {copy.photoTag}
            </span>
          )}
        </div>
      </div>

      {/* Metadata & Actions */}
      <div className="flex min-w-0 flex-1 flex-col justify-between p-3 gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <h3 className="min-w-0 truncate font-display text-[17px] font-semibold leading-snug text-[var(--ink-primary)]">
              {template.name}
            </h3>
            <Badge tone="neutral" className="shrink-0">
              {t(CATEGORY_MESSAGE_KEY[template.category])}
            </Badge>
          </div>
          <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)] line-clamp-2">
            {getLocalizedTemplateTagline(template, locale)}
          </p>

          {(template.jobRoles?.length || template.industries.length > 0) && (
            <p className="pt-0.5 text-[12px] text-[var(--ink-muted)] truncate">
              {(template.jobRoles?.length ? template.jobRoles : template.industries)
                .slice(0, 2)
                .map((tag) => getLocalizedJobRole(tag, locale))
                .join(' · ')}
            </p>
          )}
        </div>

        <TemplateCardActions
          template={template}
          customDesign={accentOverride ? previewDesign : undefined}
          isCompared={isCompared}
          compareDisabled={compareDisabled}
          onUseTemplate={onUseTemplate}
          onPreview={onPreview}
          onToggleCompare={onToggleCompare}
        />
      </div>
    </Card>
  );
});
