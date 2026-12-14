import * as React from 'react';
import { customTemplateToMetadata } from '@/components/templates/template-shared';
import type { VacancyAnalysisResult } from '@/components/shared/vacancy-input-assistant';
import { useI18n } from '@/lib/i18n';
import { TEMPLATES } from '@/lib/templates';
import type { CustomCVTemplate, TemplateMetadata } from '@/types';
import { STYLE_VARIATIONS, type CVStyleVariation } from '../types';

export function useOpportunityTemplates(params: {
  initialTemplateId?: string;
  selectedStyle: CVStyleVariation;
  analysisResult: VacancyAnalysisResult | null;
}) {
  const { initialTemplateId, selectedStyle, analysisResult } = params;
  const { t } = useI18n();

  const [customTemplates, setCustomTemplates] = React.useState<CustomCVTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = React.useState(() => {
    const requested = initialTemplateId?.trim();
    return requested && TEMPLATES.some((tpl) => tpl.id === requested)
      ? requested
      : 'editorial-classic';
  });
  const [searchQuery, setSearchQuery] = React.useState('');
  const [showAll, setShowAll] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch('/api/templates/custom', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : { templates: [] }))
      .then((data: { templates?: CustomCVTemplate[] }) => {
        if (!active || !Array.isArray(data.templates)) return;
        setCustomTemplates(data.templates);
        const requested = initialTemplateId?.trim();
        if (requested && data.templates.some((tpl) => tpl.id === requested)) {
          setSelectedTemplateId(requested);
        }
      })
      .catch(() => {
        /* Custom templates are optional during onboarding */
      });
    return () => {
      active = false;
    };
  }, [initialTemplateId]);

  const customAsMeta = React.useMemo(
    () => customTemplates.map((tpl) => customTemplateToMetadata(tpl, t)),
    [customTemplates, t],
  );
  const customTemplateIds = React.useMemo(
    () => new Set(customTemplates.map((tpl) => tpl.id)),
    [customTemplates],
  );
  const allTemplates = React.useMemo(
    () => [...customAsMeta, ...TEMPLATES],
    [customAsMeta],
  );

  const displayedTemplates = React.useMemo<TemplateMetadata[]>(() => {
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      return allTemplates.filter((tpl) =>
        `${tpl.name} ${tpl.tagline} ${tpl.category}`.toLowerCase().includes(query),
      );
    }

    const recIds = new Set<string>();
    if (analysisResult?.designRecommendation?.recommendedTemplateId) {
      recIds.add(analysisResult.designRecommendation.recommendedTemplateId);
    }
    for (const alt of analysisResult?.designRecommendation?.alternativeTemplateIds ?? []) {
      recIds.add(alt);
    }

    const styleOpt = STYLE_VARIATIONS.find((s) => s.id === selectedStyle);
    const preferredCats = new Set(styleOpt?.preferredCategories ?? ['editorial']);

    const selectedItem = allTemplates.find((tpl) => tpl.id === selectedTemplateId);
    const recommended = allTemplates.filter((tpl) => recIds.has(tpl.id));
    const customNonSelected = customAsMeta.filter(
      (tpl) => tpl.id !== selectedTemplateId && !recIds.has(tpl.id),
    );
    const styleMatched = TEMPLATES.filter(
      (tpl) =>
        tpl.id !== selectedTemplateId && !recIds.has(tpl.id) && preferredCats.has(tpl.category),
    );
    const remaining = allTemplates.filter(
      (tpl) =>
        tpl.id !== selectedTemplateId &&
        !recIds.has(tpl.id) &&
        !customTemplateIds.has(tpl.id) &&
        !preferredCats.has(tpl.category),
    );

    const ordered = [
      ...(selectedItem ? [selectedItem] : []),
      ...recommended.filter((tpl) => tpl.id !== selectedTemplateId),
      ...customNonSelected,
      ...styleMatched,
      ...remaining,
    ];

    return showAll ? ordered : ordered.slice(0, 8);
  }, [
    searchQuery,
    allTemplates,
    analysisResult,
    selectedStyle,
    selectedTemplateId,
    customAsMeta,
    customTemplateIds,
    showAll,
  ]);

  const addCustomTemplate = React.useCallback((created: CustomCVTemplate) => {
    setCustomTemplates((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    setSelectedTemplateId(created.id);
  }, []);

  return {
    allTemplates,
    customTemplateIds,
    selectedTemplateId,
    setSelectedTemplateId,
    searchQuery,
    setSearchQuery,
    showAll,
    setShowAll,
    displayedTemplates,
    totalCount: allTemplates.length,
    isCustomSelected: customTemplateIds.has(selectedTemplateId),
    addCustomTemplate,
  };
}
