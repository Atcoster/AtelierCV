import type { CustomCVTemplate, TemplateMetadata } from '@/types';
import type { AppLocale } from '@/lib/i18n';
import {
  getTemplateVariantStyle,
  TEMPLATES,
  type TemplateCategory,
} from '@/lib/templates';
import { getLocalizedJobRole, getLocalizedTemplateTagline, type getTemplateGalleryCopy } from './template-i18n';

export type VisualStyleFilter =
  | 'all'
  | 'premium-visual'
  | 'dark-sidebar'
  | 'top-banner'
  | 'with-icons'
  | 'ats-classic';

export interface ActiveFilterChip {
  id: string;
  label: string;
  onClear: () => void;
}

export function getVisualStyleOptions(
  copy: ReturnType<typeof getTemplateGalleryCopy>,
): Array<{ id: VisualStyleFilter; label: string }> {
  return [
    { id: 'all', label: copy.layoutFilters.all },
    { id: 'premium-visual', label: copy.layoutFilters.premiumVisual },
    { id: 'dark-sidebar', label: copy.layoutFilters.darkSidebar },
    { id: 'top-banner', label: copy.layoutFilters.topBanner },
    { id: 'with-icons', label: copy.layoutFilters.withIcons },
    { id: 'ats-classic', label: copy.layoutFilters.atsClassic },
  ];
}

function matchesVisualStyle(tpl: TemplateMetadata, visualStyle: VisualStyleFilter): boolean {
  if (visualStyle === 'all') return true;
  const variant = getTemplateVariantStyle(tpl.id);
  if (
    visualStyle === 'premium-visual' &&
    (!tpl.defaultDesign.layout.premiumVariant ||
      tpl.defaultDesign.layout.premiumVariant === 'none')
  ) {
    return false;
  }
  if (visualStyle === 'dark-sidebar' && variant.sidebarStyle !== 'full-bleed-dark') {
    return false;
  }
  if (
    visualStyle === 'top-banner' &&
    variant.headerStyle !== 'full-bleed-banner' &&
    variant.headerStyle !== 'two-tone-banner' &&
    variant.headerStyle !== 'full-width-band' &&
    variant.headerStyle !== 'ribbon-accent'
  ) {
    return false;
  }
  if (
    visualStyle === 'with-icons' &&
    !tpl.defaultDesign.icons.showContactIcons &&
    !tpl.defaultDesign.icons.showSectionIcons
  ) {
    return false;
  }
  if (
    visualStyle === 'ats-classic' &&
    (tpl.atsCompatibility !== 'highest' || tpl.defaultDesign.layout.columns !== 1)
  ) {
    return false;
  }
  return true;
}

export function filterBuiltInTemplates(params: {
  category: 'all' | TemplateCategory;
  jobRole: string;
  visualStyle: VisualStyleFilter;
  searchQuery: string;
  atsHighestOnly: boolean;
  favoritesOnly: boolean;
  photoFriendlyOnly: boolean;
  favoriteIds: string[];
  locale?: AppLocale;
}): TemplateMetadata[] {
  const q = params.searchQuery.trim().toLowerCase();
  return TEMPLATES.filter((tpl) => {
    if (params.category === 'premium') {
      if (tpl.tier !== 'premium' && tpl.category !== 'premium') return false;
    } else if (params.category !== 'all' && tpl.category !== params.category) {
      return false;
    }
    if (params.jobRole !== 'all' && !(tpl.jobRoles ?? []).includes(params.jobRole)) {
      return false;
    }
    if (params.atsHighestOnly && tpl.atsCompatibility !== 'highest') return false;
    if (params.favoritesOnly && !params.favoriteIds.includes(tpl.id)) return false;
    if (params.photoFriendlyOnly && !tpl.supportsPhoto) return false;
    if (!matchesVisualStyle(tpl, params.visualStyle)) return false;
    if (!q) return true;

    const haystack = [
      tpl.name,
      tpl.tagline,
      params.locale ? getLocalizedTemplateTagline(tpl, params.locale) : '',
      tpl.description,
      tpl.category,
      tpl.tier ?? 'classic',
      tpl.blueprint,
      tpl.defaultDesign.typography.headingFont,
      tpl.defaultDesign.typography.bodyFont,
      ...(tpl.jobRoles ?? []),
      ...tpl.industries,
      ...tpl.seniorityLevels,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function filterCustomTemplates(params: {
  customTemplates: CustomCVTemplate[];
  myCustomOnly: boolean;
  category: 'all' | TemplateCategory;
  atsHighestOnly: boolean;
  searchQuery: string;
}): CustomCVTemplate[] {
  const q = params.searchQuery.trim().toLowerCase();
  return params.customTemplates.filter((tpl) => {
    if (!params.myCustomOnly && params.category !== 'all' && tpl.category !== params.category) {
      return false;
    }
    if (params.atsHighestOnly && !tpl.designConfig.atsFriendlyMode) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      tpl.name,
      tpl.description,
      tpl.category,
      tpl.samplePrompt,
      tpl.designConfig.typography.headingFont,
      tpl.designConfig.typography.bodyFont,
      tpl.designConfig.layout.blueprint,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function buildHiddenActiveChips(params: {
  locale: AppLocale;
  copy: ReturnType<typeof getTemplateGalleryCopy>;
  filterFavoritesLabel: string;
  jobRole: string;
  visualStyle: VisualStyleFilter;
  atsHighestOnly: boolean;
  favoritesOnly: boolean;
  photoFriendlyOnly: boolean;
  visualStyleOptions: Array<{ id: VisualStyleFilter; label: string }>;
  onClearJobRole: () => void;
  onClearVisualStyle: () => void;
  onClearAts: () => void;
  onClearFavorites: () => void;
  onClearPhoto: () => void;
}): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  if (params.jobRole !== 'all') {
    chips.push({
      id: 'role',
      label: getLocalizedJobRole(params.jobRole, params.locale),
      onClear: params.onClearJobRole,
    });
  }
  if (params.visualStyle !== 'all') {
    chips.push({
      id: 'style',
      label:
        params.visualStyleOptions.find((item) => item.id === params.visualStyle)?.label ??
        params.visualStyle,
      onClear: params.onClearVisualStyle,
    });
  }
  if (params.atsHighestOnly) {
    chips.push({ id: 'ats', label: params.copy.atsHighestOnly, onClear: params.onClearAts });
  }
  if (params.favoritesOnly) {
    chips.push({ id: 'fav', label: params.filterFavoritesLabel, onClear: params.onClearFavorites });
  }
  if (params.photoFriendlyOnly) {
    chips.push({ id: 'photo', label: params.copy.photoFriendly, onClear: params.onClearPhoto });
  }
  return chips;
}
