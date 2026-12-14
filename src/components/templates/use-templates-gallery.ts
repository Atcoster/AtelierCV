import * as React from 'react';
import type {
  CareerProfile,
  CustomCVTemplate,
  CVDesignConfig,
  PaperFormat,
  TemplateMetadata,
} from '@/types';
import { getLocalizedSampleProfile } from '@/lib/templates';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/ui';
import {
  deleteCustomTemplateApi,
  fetchTemplateFavoritesApi,
  toggleTemplateFavoriteApi,
} from './gallery-api';
import { getTemplateGalleryCopy } from './template-i18n';
import { profileHasContent } from './template-shared';
import { useGalleryFilters } from './use-gallery-filters';

export interface UseTemplateTarget {
  template: TemplateMetadata;
  paperFormat: PaperFormat;
  customDesign?: CVDesignConfig;
  isCustomTemplate?: boolean;
}

export function useTemplatesGallery({
  initialProfile,
  initialFavoriteIds,
  initialCustomTemplates,
}: {
  initialProfile: CareerProfile | null;
  initialFavoriteIds: string[];
  initialCustomTemplates: CustomCVTemplate[];
}) {
  const { pushToast } = useToast();
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  const [favoriteIds, setFavoriteIds] = React.useState<string[]>(initialFavoriteIds);
  const [customTemplates, setCustomTemplates] = React.useState<CustomCVTemplate[]>(
    initialCustomTemplates,
  );
  const [compareIds, setCompareIds] = React.useState<string[]>([]);
  const [useRealProfilePreview, setUseRealProfilePreview] = React.useState(
    profileHasContent(initialProfile),
  );

  const [aiStudioOpen, setAiStudioOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<CustomCVTemplate | null>(null);
  const [deletingCustom, setDeletingCustom] = React.useState(false);
  const [previewTarget, setPreviewTarget] = React.useState<TemplateMetadata | null>(null);
  const [compareOpen, setCompareOpen] = React.useState(false);
  const [useTarget, setUseTarget] = React.useState<UseTemplateTarget | null>(null);
  const [hydrating, setHydrating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const filters = useGalleryFilters({ favoriteIds, customTemplates, compareIds });

  const hasRealContent = profileHasContent(initialProfile);
  const localizedSampleProfile = React.useMemo(() => getLocalizedSampleProfile(locale), [locale]);
  const activeCardProfile =
    useRealProfilePreview && initialProfile ? initialProfile : localizedSampleProfile;

  const handleToggleFavorite = async (templateId: string) => {
    const wasFav = favoriteIds.includes(templateId);
    setFavoriteIds(wasFav ? favoriteIds.filter((id) => id !== templateId) : [...favoriteIds, templateId]);
    setError(null);
    try {
      const next = await toggleTemplateFavoriteApi(templateId, t('templates.favoriteUpdateError'));
      if (next) setFavoriteIds(next);
      pushToast({ title: wasFav ? copy.toastFavRemoved : copy.toastFavAdded, tone: 'info' });
    } catch (err) {
      setFavoriteIds(favoriteIds);
      setError(err instanceof Error ? err.message : t('errors.saveFailed'));
    }
  };

  const handleToggleCompare = (templateId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(templateId)) return prev.filter((id) => id !== templateId);
      if (prev.length >= 3) {
        pushToast({ title: copy.toastCompareLimitTitle, description: copy.toastCompareLimitDesc, tone: 'warning' });
        return prev;
      }
      return [...prev, templateId];
    });
  };

  const refreshFavorites = async () => {
    setHydrating(true);
    setError(null);
    try {
      const next = await fetchTemplateFavoritesApi(t('errors.loadFailed'));
      if (next) setFavoriteIds(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.loadFailed'));
    } finally {
      setHydrating(false);
    }
  };

  const handleDeleteCustomTemplate = async () => {
    if (!deleteTarget || deletingCustom) return;
    setDeletingCustom(true);
    setError(null);
    try {
      await deleteCustomTemplateApi(deleteTarget.id, t('templates.deleteCustomError'));
      const deletedName = deleteTarget.name;
      setCustomTemplates((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      pushToast({
        title: t('templates.customDeletedToastTitle'),
        description: t('templates.customDeletedToastDesc', { name: deletedName }),
        tone: 'info',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('templates.deleteCustomError'));
    } finally {
      setDeletingCustom(false);
    }
  };

  return {
    t,
    filters,
    favoriteIds,
    customTemplates,
    setCustomTemplates,
    compareIds,
    setCompareIds,
    useRealProfilePreview,
    setUseRealProfilePreview,
    aiStudioOpen,
    setAiStudioOpen,
    deleteTarget,
    setDeleteTarget,
    deletingCustom,
    previewTarget,
    setPreviewTarget,
    compareOpen,
    setCompareOpen,
    useTarget,
    setUseTarget,
    hydrating,
    error,
    hasRealContent,
    activeCardProfile,
    handleToggleFavorite,
    handleToggleCompare,
    refreshFavorites,
    handleDeleteCustomTemplate,
  };
}
