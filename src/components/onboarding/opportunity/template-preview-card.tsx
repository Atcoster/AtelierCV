import { Check } from 'lucide-react';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { getLocalizedTemplateTagline } from '@/components/templates/template-i18n';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { applyTemplateToDesign } from '@/lib/templates';
import type { CareerProfile, DesignRecommendation, TemplateMetadata } from '@/types';
import { TEMPLATE_CATEGORY_KEYS } from './opportunity-helpers';

export interface TemplatePreviewCardProps {
  template: TemplateMetadata;
  profile: CareerProfile;
  isSelected: boolean;
  isRecommended: boolean;
  isCustom?: boolean;
  companyPalette?: DesignRecommendation['recommendedPalette'];
  applyCompanyPalette: boolean;
  onSelect: (id: string) => void;
}

export function TemplatePreviewCard({
  template,
  profile,
  isSelected,
  isRecommended,
  isCustom = false,
  companyPalette,
  applyCompanyPalette,
  onSelect,
}: TemplatePreviewCardProps) {
  const { t, locale } = useI18n();
  const baseDesign = {
    ...(isCustom ? template.defaultDesign : applyTemplateToDesign(template.id)),
    documentLocale: locale,
  };
  const previewDesign =
    applyCompanyPalette && companyPalette && !isCustom
      ? {
          ...baseDesign,
          colors: {
            ...baseDesign.colors,
            primary: companyPalette.primary,
            accent: companyPalette.accent,
            headings: companyPalette.headings,
          },
        }
      : baseDesign;
  const categoryKey = TEMPLATE_CATEGORY_KEYS[template.category];

  return (
    <button
      type="button"
      onClick={() => onSelect(template.id)}
      className={cn(
        'group flex flex-col overflow-hidden rounded-xl border text-left transition-colors duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
        isSelected
          ? 'border-[var(--accent)] bg-[var(--bg-tile)] ring-2 ring-[var(--accent)]/25'
          : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] hover:border-[var(--border-strong)]',
      )}
    >
      <div className="relative w-full aspect-[210/297] overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-desk)] p-2.5 flex items-start justify-center">
        <div inert className="origin-top pointer-events-none select-none shadow-sm">
          <CVDocumentRenderer
            profile={profile}
            design={previewDesign}
            scale={0.3}
            asPreview
            clipToSinglePage
          />
        </div>
        {isRecommended && (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2 py-0.5 text-[12px] font-semibold text-white shadow-sm">
            <Check className="h-3 w-3" aria-hidden="true" />
            {t('create.badgeRecommended')}
          </span>
        )}
        {isCustom && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 px-2 py-0.5 text-[12px] font-semibold text-[var(--ink-primary)] shadow-sm">
            {t('create.mySavedTemplatesBadge')}
          </span>
        )}
      </div>

      <div className="p-2.5 space-y-1 w-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[14px] font-semibold text-[var(--ink-primary)] truncate">
            {template.name}
          </span>
          <Badge tone={isSelected ? 'accent' : 'neutral'}>
            {categoryKey ? t(categoryKey) : template.category}
          </Badge>
        </div>
        <p className="text-[12.5px] text-[var(--ink-secondary)] line-clamp-2">
          {getLocalizedTemplateTagline(template, locale)}
        </p>
      </div>
    </button>
  );
}
