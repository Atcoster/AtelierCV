import * as React from 'react';
import type { VacancyAnalysisResult } from '@/components/shared/vacancy-input-assistant';
import { useI18n } from '@/lib/i18n';
import { TEMPLATES } from '@/lib/templates';
import type { CareerProfile, CustomCVTemplate } from '@/types';
import {
  STYLE_VARIATIONS,
  type CVStyleVariation,
  type InitialOpportunityContext,
} from '../types';
import { generateCvApi } from './opportunity-helpers';
import { useOpportunityTemplates } from './use-opportunity-templates';

export function useOpportunityState(
  profile: CareerProfile,
  onGenerated: (cvId: string) => void,
  initialOpportunity?: InitialOpportunityContext,
) {
  const { t, locale } = useI18n();
  const hasExplicitOpportunity = Boolean(
    initialOpportunity?.companyName ||
      initialOpportunity?.roleTitle ||
      initialOpportunity?.jobDescription ||
      initialOpportunity?.jobAnalysisId,
  );
  const [targetMode, setTargetMode] = React.useState<'tailored' | 'general'>(
    hasExplicitOpportunity ? 'tailored' : 'general',
  );
  const [offerOpen, setOfferOpen] = React.useState(hasExplicitOpportunity);
  const [jobTitle, setJobTitle] = React.useState(() => initialOpportunity?.roleTitle ?? '');
  const [companyName, setCompanyName] = React.useState(
    () => initialOpportunity?.companyName ?? '',
  );
  const [jobDescription, setJobDescription] = React.useState(
    () => initialOpportunity?.jobDescription ?? '',
  );
  const [analyzing, setAnalyzing] = React.useState(false);
  const [analysisResult, setAnalysisResult] = React.useState<VacancyAnalysisResult | null>(null);
  const [selectedStyle, setSelectedStyle] = React.useState<CVStyleVariation>('professional');
  const [useCompanyDesign, setUseCompanyDesign] = React.useState(true);
  const [aiStudioOpen, setAiStudioOpen] = React.useState(false);
  const [highlightClone, setHighlightClone] = React.useState(false);
  const [cvTitle, setCvTitle] = React.useState(() => {
    const name = profile.personalDetails.fullName.trim();
    return name ? t('create.defaultCvTitleWithName', { name }) : t('create.defaultCvTitle');
  });
  const [generating, setGenerating] = React.useState(false);
  const [generateError, setGenerateError] = React.useState<string | null>(null);

  const templates = useOpportunityTemplates({
    initialTemplateId: initialOpportunity?.templateId,
    selectedStyle,
    analysisResult,
  });

  React.useEffect(() => {
    const person = profile.personalDetails.fullName.trim();
    const role = analysisResult?.jobAnalysis.jobTitle || jobTitle.trim();
    const company = analysisResult?.jobAnalysis.companyName || companyName.trim();
    if (role && company) {
      setCvTitle(person ? `${person} — ${role} (${company})` : `${role} — ${company}`);
    } else if (role) {
      setCvTitle(person ? `${person} — ${role}` : role);
    } else {
      setCvTitle(
        person ? t('create.generalCvTitleWithName', { name: person }) : t('create.generalCvTitle'),
      );
    }
  }, [analysisResult, jobTitle, companyName, profile.personalDetails.fullName, t]);

  const handleAnalysisComplete = (result: VacancyAnalysisResult) => {
    setAnalysisResult(result);
    setTargetMode('tailored');
    if (result.designRecommendation?.recommendedTemplateId) {
      templates.setSelectedTemplateId(result.designRecommendation.recommendedTemplateId);
    }
  };

  const handleClearAnalysis = () => {
    setAnalysisResult(null);
    setTargetMode('general');
  };

  const handleStyleChange = (styleId: CVStyleVariation) => {
    setSelectedStyle(styleId);
    const styleOpt = STYLE_VARIATIONS.find((s) => s.id === styleId);
    const firstMatch = TEMPLATES.find((tpl) => styleOpt?.preferredCategories.includes(tpl.category));
    if (firstMatch) templates.setSelectedTemplateId(firstMatch.id);
  };

  const handleGenerate = async (override?: {
    templateId?: string;
    preserveCustomDesign?: boolean;
  }) => {
    setGenerateError(null);
    setGenerating(true);
    const effectiveTemplateId = override?.templateId ?? templates.selectedTemplateId;
    const isCustom =
      Boolean(override?.preserveCustomDesign) || templates.customTemplateIds.has(effectiveTemplateId);
    const effectiveJobAnalysisId =
      analysisResult?.jobAnalysis.id ??
      (targetMode === 'tailored' ? initialOpportunity?.jobAnalysisId : undefined);
    try {
      const cvId = await generateCvApi(
        {
          profile,
          jobAnalysisId: effectiveJobAnalysisId,
          templateId: effectiveTemplateId,
          preserveCustomDesign: isCustom,
          style: selectedStyle,
          title: cvTitle.trim() || t('create.untitledCv'),
          documentLocale: locale,
          useCompanyDesign:
            !isCustom &&
            useCompanyDesign &&
            Boolean(analysisResult?.designRecommendation?.recommendedPalette),
        },
        t('create.generateFailedError'),
      );
      onGenerated(cvId);
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : t('create.generateFailedError'));
      throw err;
    } finally {
      setGenerating(false);
    }
  };

  const openAiStudio = (cloneMode: boolean) => {
    setHighlightClone(cloneMode);
    setAiStudioOpen(true);
  };

  const handleCustomSaved = (created: CustomCVTemplate) => {
    templates.addCustomTemplate(created);
  };

  const handleCustomSavedAndUse = async (created: CustomCVTemplate) => {
    templates.addCustomTemplate(created);
    await handleGenerate({ templateId: created.id, preserveCustomDesign: true });
    setAiStudioOpen(false);
  };

  return {
    offerOpen,
    setOfferOpen,
    jobTitle,
    setJobTitle,
    companyName,
    setCompanyName,
    jobDescription,
    setJobDescription,
    analyzing,
    setAnalyzing,
    analysisResult,
    selectedStyle,
    useCompanyDesign,
    setUseCompanyDesign,
    cvTitle,
    setCvTitle,
    generating,
    generateError,
    aiStudioOpen,
    highlightClone,
    setAiStudioOpen,
    templates,
    handleAnalysisComplete,
    handleClearAnalysis,
    handleStyleChange,
    handleGenerate,
    openAiStudio,
    handleCustomSaved,
    handleCustomSavedAndUse,
  };
}
