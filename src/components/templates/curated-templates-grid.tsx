import { LayoutTemplate } from 'lucide-react';
import type { CareerProfile, CVDesignConfig, TemplateMetadata } from '@/types';
import { TEMPLATES } from '@/lib/templates';
import { useI18n } from '@/lib/i18n';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import { TemplateCard } from './template-card';
import { getTemplateGalleryCopy } from './template-i18n';

export function CuratedTemplatesGrid({
  hydrating,
  filteredTemplates,
  showCuratedSectionHeading,
  activeCardProfile,
  favoriteIds,
  compareIds,
  onResetFilters,
  onToggleFavorite,
  onToggleCompare,
  onPreview,
  onUseTemplate,
}: {
  hydrating: boolean;
  filteredTemplates: TemplateMetadata[];
  showCuratedSectionHeading: boolean;
  activeCardProfile: CareerProfile;
  favoriteIds: string[];
  compareIds: string[];
  onResetFilters: () => void;
  onToggleFavorite: (templateId: string) => void;
  onToggleCompare: (templateId: string) => void;
  onPreview: (template: TemplateMetadata) => void;
  onUseTemplate: (template: TemplateMetadata, customDesign?: CVDesignConfig) => void;
}) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  if (hydrating) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-4 space-y-3"
          >
            <Skeleton className="w-full aspect-[210/297]" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (filteredTemplates.length === 0) {
    return (
      <EmptyState
        icon={<LayoutTemplate className="h-5 w-5" aria-hidden="true" />}
        title={copy.emptyTitle}
        description={copy.emptyDescription.replace('{count}', String(TEMPLATES.length))}
        action={
          <Button variant="primary" onClick={onResetFilters}>
            {copy.resetAllFilters}
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {showCuratedSectionHeading && (
        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
          <h3 className="font-display text-[20px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {t('templates.curatedArchiveTitle')}
          </h3>
          <span className="text-[12.5px] text-[var(--ink-muted)] tabular-nums">
            {filteredTemplates.length} {copy.templatesBadge}
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
        {filteredTemplates.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            previewProfile={activeCardProfile}
            isFavorite={favoriteIds.includes(template.id)}
            isCompared={compareIds.includes(template.id)}
            compareDisabled={compareIds.length >= 3}
            onToggleFavorite={onToggleFavorite}
            onToggleCompare={onToggleCompare}
            onPreview={onPreview}
            onUseTemplate={onUseTemplate}
          />
        ))}
      </div>
    </div>
  );
}
