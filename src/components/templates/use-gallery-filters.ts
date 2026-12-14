import * as React from 'react';
import type { CustomCVTemplate, TemplateMetadata } from '@/types';
import { TEMPLATES, type TemplateCategory } from '@/lib/templates';
import { useI18n } from '@/lib/i18n';
import {
  buildHiddenActiveChips,
  filterBuiltInTemplates,
  filterCustomTemplates,
  getVisualStyleOptions,
  type VisualStyleFilter,
} from './gallery-filters';
import { getTemplateGalleryCopy } from './template-i18n';

export function useGalleryFilters({
  favoriteIds,
  customTemplates,
  compareIds,
}: {
  favoriteIds: string[];
  customTemplates: CustomCVTemplate[];
  compareIds: string[];
}) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  const [category, setCategory] = React.useState<'all' | TemplateCategory>('all');
  const [jobRole, setJobRole] = React.useState<string>('all');
  const [visualStyle, setVisualStyle] = React.useState<VisualStyleFilter>('all');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [atsHighestOnly, setAtsHighestOnly] = React.useState(false);
  const [favoritesOnly, setFavoritesOnly] = React.useState(false);
  const [photoFriendlyOnly, setPhotoFriendlyOnly] = React.useState(false);
  const [myCustomOnly, setMyCustomOnly] = React.useState(false);
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  const filteredTemplates = React.useMemo(
    () =>
      filterBuiltInTemplates({
        category,
        jobRole,
        visualStyle,
        searchQuery,
        atsHighestOnly,
        favoritesOnly,
        photoFriendlyOnly,
        favoriteIds,
        locale,
      }),
    [category, jobRole, visualStyle, searchQuery, atsHighestOnly, favoritesOnly, photoFriendlyOnly, favoriteIds, locale],
  );

  const filteredCustomTemplates = React.useMemo(
    () => filterCustomTemplates({ customTemplates, myCustomOnly, category, atsHighestOnly, searchQuery }),
    [customTemplates, myCustomOnly, category, atsHighestOnly, searchQuery],
  );

  const compareTemplates = React.useMemo(
    () =>
      compareIds
        .map((id) => TEMPLATES.find((item) => item.id === id))
        .filter((item): item is TemplateMetadata => Boolean(item)),
    [compareIds],
  );

  const resetFilters = () => {
    setCategory('all');
    setJobRole('all');
    setVisualStyle('all');
    setSearchQuery('');
    setAtsHighestOnly(false);
    setFavoritesOnly(false);
    setPhotoFriendlyOnly(false);
    setMyCustomOnly(false);
  };

  const visualStyleOptions = getVisualStyleOptions(copy);
  const hiddenActiveChips = buildHiddenActiveChips({
    locale,
    copy,
    filterFavoritesLabel: t('templates.filterFavorites'),
    jobRole,
    visualStyle,
    atsHighestOnly,
    favoritesOnly,
    photoFriendlyOnly,
    visualStyleOptions,
    onClearJobRole: () => setJobRole('all'),
    onClearVisualStyle: () => setVisualStyle('all'),
    onClearAts: () => setAtsHighestOnly(false),
    onClearFavorites: () => setFavoritesOnly(false),
    onClearPhoto: () => setPhotoFriendlyOnly(false),
  });

  return {
    category,
    setCategory,
    jobRole,
    setJobRole,
    visualStyle,
    setVisualStyle,
    searchQuery,
    setSearchQuery,
    atsHighestOnly,
    setAtsHighestOnly,
    favoritesOnly,
    setFavoritesOnly,
    photoFriendlyOnly,
    setPhotoFriendlyOnly,
    myCustomOnly,
    setMyCustomOnly,
    filtersOpen,
    setFiltersOpen,
    filteredTemplates,
    filteredCustomTemplates,
    compareTemplates,
    visualStyleOptions,
    hiddenActiveChips,
    shownCount: myCustomOnly ? filteredCustomTemplates.length : filteredTemplates.length,
    totalCount: myCustomOnly ? customTemplates.length : TEMPLATES.length,
    showCustomSection:
      myCustomOnly ||
      (filteredCustomTemplates.length > 0 &&
        !favoritesOnly &&
        visualStyle === 'all' &&
        jobRole === 'all'),
    showCuratedSectionHeading:
      filteredCustomTemplates.length > 0 &&
      !favoritesOnly &&
      visualStyle === 'all' &&
      jobRole === 'all',
    hasAnyActiveFilter: Boolean(
      category !== 'all' ||
        jobRole !== 'all' ||
        visualStyle !== 'all' ||
        searchQuery ||
        atsHighestOnly ||
        favoritesOnly ||
        photoFriendlyOnly ||
        myCustomOnly,
    ),
    resetFilters,
  };
}
