import type { CareerProfile, CustomCVTemplate } from '@/types';
import { ErrorBanner } from '@/components/ui';
import { CuratedTemplatesGrid } from './curated-templates-grid';
import { CustomTemplatesSection } from './custom-templates-section';
import { TemplatesCompareBar } from './gallery-compare-bar';
import { TemplatesFilterBar } from './gallery-filter-bar';
import { TemplatesGalleryHeader } from './gallery-header';
import { TemplatesGalleryModals } from './gallery-modals';
import { useTemplatesGallery } from './use-templates-gallery';

export interface TemplatesGalleryClientProps {
  initialProfile: CareerProfile | null;
  initialFavoriteIds: string[];
  initialCustomTemplates?: CustomCVTemplate[];
  embedded?: boolean;
}

export function TemplatesGalleryClient({
  initialProfile,
  initialFavoriteIds,
  initialCustomTemplates = [],
  embedded = false,
}: TemplatesGalleryClientProps) {
  const g = useTemplatesGallery({
    initialProfile,
    initialFavoriteIds,
    initialCustomTemplates,
  });
  const f = g.filters;

  return (
    <div className="space-y-4">
      <TemplatesGalleryHeader
        hasRealContent={g.hasRealContent}
        useRealProfilePreview={g.useRealProfilePreview}
        onUseRealProfilePreviewChange={g.setUseRealProfilePreview}
        onOpenAiStudio={() => g.setAiStudioOpen(true)}
        embedded={embedded}
      />

      {g.error && (
        <ErrorBanner
          message={g.error}
          onRetry={g.refreshFavorites}
          retryLabel={g.t('common.retry')}
        />
      )}

      <TemplatesFilterBar
        category={f.category}
        onCategoryChange={f.setCategory}
        searchQuery={f.searchQuery}
        onSearchQueryChange={f.setSearchQuery}
        customTemplatesCount={g.customTemplates.length}
        myCustomOnly={f.myCustomOnly}
        onToggleMyCustomOnly={() => f.setMyCustomOnly((prev) => !prev)}
        filtersOpen={f.filtersOpen}
        onToggleFiltersOpen={() => f.setFiltersOpen((prev) => !prev)}
        hiddenActiveChips={f.hiddenActiveChips}
        shownCount={f.shownCount}
        totalCount={f.totalCount}
        jobRole={f.jobRole}
        onJobRoleChange={f.setJobRole}
        visualStyle={f.visualStyle}
        visualStyleOptions={f.visualStyleOptions}
        onSelectVisualStyle={(style) => {
          f.setMyCustomOnly(false);
          f.setVisualStyle(style);
        }}
        atsHighestOnly={f.atsHighestOnly}
        onAtsHighestOnlyChange={f.setAtsHighestOnly}
        favoritesOnly={f.favoritesOnly}
        favoritesCount={g.favoriteIds.length}
        onFavoritesOnlyChange={f.setFavoritesOnly}
        photoFriendlyOnly={f.photoFriendlyOnly}
        onPhotoFriendlyOnlyChange={f.setPhotoFriendlyOnly}
        hasAnyActiveFilter={f.hasAnyActiveFilter}
        onResetFilters={f.resetFilters}
      />

      <TemplatesCompareBar
        compareTemplates={f.compareTemplates}
        onClear={() => g.setCompareIds([])}
        onOpenCompare={() => g.setCompareOpen(true)}
      />

      <CustomTemplatesSection
        visible={f.showCustomSection}
        totalCustomCount={g.customTemplates.length}
        filteredCustomTemplates={f.filteredCustomTemplates}
        previewProfile={g.activeCardProfile}
        onOpenAiStudio={() => g.setAiStudioOpen(true)}
        onResetFilters={f.resetFilters}
        onDelete={g.setDeleteTarget}
        onUse={(customTpl, asMetadata) =>
          g.setUseTarget({
            template: asMetadata,
            paperFormat: 'A4',
            customDesign: customTpl.designConfig,
            isCustomTemplate: true,
          })
        }
        onPreview={g.setPreviewTarget}
      />

      {!f.myCustomOnly && (
        <CuratedTemplatesGrid
          hydrating={g.hydrating}
          filteredTemplates={f.filteredTemplates}
          showCuratedSectionHeading={f.showCuratedSectionHeading}
          activeCardProfile={g.activeCardProfile}
          favoriteIds={g.favoriteIds}
          compareIds={g.compareIds}
          onResetFilters={f.resetFilters}
          onToggleFavorite={g.handleToggleFavorite}
          onToggleCompare={g.handleToggleCompare}
          onPreview={g.setPreviewTarget}
          onUseTemplate={(tpl, customDesign) =>
            g.setUseTarget({ template: tpl, paperFormat: 'A4', customDesign })
          }
        />
      )}

      <TemplatesGalleryModals
        initialProfile={initialProfile}
        hasRealContent={g.hasRealContent}
        activeCardProfile={g.activeCardProfile}
        favoriteIds={g.favoriteIds}
        customTemplates={g.customTemplates}
        compareTemplates={f.compareTemplates}
        aiStudioOpen={g.aiStudioOpen}
        onCloseAiStudio={() => g.setAiStudioOpen(false)}
        onCustomSaved={(created) => {
          g.setCustomTemplates((prev) => [
            created,
            ...prev.filter((item) => item.id !== created.id),
          ]);
          f.resetFilters();
        }}
        onCustomSavedAndUse={(created, asMetadata) => {
          g.setCustomTemplates((prev) => [
            created,
            ...prev.filter((item) => item.id !== created.id),
          ]);
          g.setAiStudioOpen(false);
          g.setUseTarget({
            template: asMetadata,
            paperFormat: 'A4',
            customDesign: created.designConfig,
            isCustomTemplate: true,
          });
        }}
        deleteTarget={g.deleteTarget}
        deletingCustom={g.deletingCustom}
        onCloseDelete={() => {
          if (!g.deletingCustom) g.setDeleteTarget(null);
        }}
        onConfirmDelete={g.handleDeleteCustomTemplate}
        previewTarget={g.previewTarget}
        onClosePreview={() => g.setPreviewTarget(null)}
        onToggleFavorite={g.handleToggleFavorite}
        onSelectUseFromPreview={(target) => {
          g.setPreviewTarget(null);
          g.setUseTarget(target);
        }}
        compareOpen={g.compareOpen}
        onCloseCompare={() => g.setCompareOpen(false)}
        onRemoveFromCompare={(id) =>
          g.setCompareIds((prev) => prev.filter((item) => item !== id))
        }
        onUseFromCompare={(tpl) => {
          g.setCompareOpen(false);
          g.setUseTarget({ template: tpl, paperFormat: 'A4' });
        }}
        useTarget={g.useTarget}
        onCloseUse={() => g.setUseTarget(null)}
      />
    </div>
  );
}
