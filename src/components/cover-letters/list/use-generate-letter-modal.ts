import * as React from 'react';
import { useNavigate } from 'react-router';
import type { CustomCoverLetterTemplate, CVDocument, JobAnalysis } from '@/types';
import type { VacancyAnalysisResult } from '@/components/shared/vacancy-input-assistant';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  resolveCoverLetterTemplate,
  sanitizeHexColor,
} from '@/lib/templates/cover-letter-templates';
import {
  buildPrefilledFormFromQuery,
  createInitialGenerateLetterForm,
  submitGenerateCoverLetter,
} from './generate-letter-api';
import type { GenerateLetterFormState } from './types';

interface UseGenerateLetterModalOptions {
  loading: boolean;
  cvs: CVDocument[];
  cvMap: Map<string, CVDocument>;
  customTemplates: CustomCoverLetterTemplate[];
  setAnalyses: React.Dispatch<React.SetStateAction<JobAnalysis[]>>;
}

/**
 * Manages the 1-click Generate Cover Letter modal state, query prefill, and submission.
 */
export function useGenerateLetterModal({
  loading,
  cvs,
  cvMap,
  customTemplates,
  setAnalyses,
}: UseGenerateLetterModalOptions) {
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const { pushToast } = useToast();

  const [genOpen, setGenOpen] = React.useState(false);
  const [genError, setGenError] = React.useState<string | null>(null);
  const [generating, setGenerating] = React.useState(false);
  const queryPrefillAppliedRef = React.useRef(false);
  const [form, setForm] = React.useState<GenerateLetterFormState>(() =>
    createInitialGenerateLetterForm(locale),
  );

  const updateForm = React.useCallback((patch: Partial<GenerateLetterFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  React.useEffect(() => {
    const firstCv = cvs[0];
    if (firstCv) {
      setForm((prev) => (prev.cvId ? prev : { ...prev, cvId: firstCv.id }));
    }
  }, [cvs]);

  React.useEffect(() => {
    if (loading || queryPrefillAppliedRef.current) return;
    setForm((prev) => {
      const next = buildPrefilledFormFromQuery(prev, cvs, locale);
      if (!next) return prev;
      queryPrefillAppliedRef.current = true;
      setGenOpen(true);
      return next;
    });
  }, [loading, cvs, locale]);

  const selectedCv = form.cvId ? cvMap.get(form.cvId) : undefined;
  const selectedTemplate = React.useMemo(
    () => resolveCoverLetterTemplate(form.selectedTemplateId, customTemplates, locale),
    [form.selectedTemplateId, customTemplates, locale],
  );
  const companyAccent = React.useMemo(() => {
    const accent = form.vacancyAnalysis?.designRecommendation?.recommendedPalette?.accent;
    if (!form.useCompanyDesign || !accent) return null;
    return sanitizeHexColor(accent, selectedTemplate.accentColor);
  }, [form.useCompanyDesign, form.vacancyAnalysis, selectedTemplate.accentColor]);

  const handleVacancyAnalysisComplete = (result: VacancyAnalysisResult) => {
    setAnalyses((prev) => [
      result.jobAnalysis,
      ...prev.filter((a) => a.id !== result.jobAnalysis.id),
    ]);
    setForm((prev) => ({
      ...prev,
      vacancyAnalysis: result,
      jobAnalysisId: result.jobAnalysis.id,
      companyName: result.jobAnalysis.companyName || prev.companyName,
      roleTitle: result.jobAnalysis.jobTitle || prev.roleTitle,
      jobDescription: result.jobAnalysis.rawDescription || prev.jobDescription,
    }));
  };

  const openGenerateModal = React.useCallback(
    (presetTemplateId?: string, accentOverride?: string | null) => {
      setGenError(null);
      setForm((prev) => ({
        ...prev,
        selectedTemplateId: presetTemplateId ?? prev.selectedTemplateId,
        selectedAccentOverride: accentOverride ?? null,
        cvId: prev.cvId || cvs[0]?.id || '',
        documentLocale: locale,
        showAdvanced: Boolean(prev.companyName.trim() || prev.roleTitle.trim()),
      }));
      setGenOpen(true);
    },
    [cvs, locale],
  );

  const handleGenerate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (generating) return;

    const hasContext = Boolean(
      form.cvId ||
        form.jobDescription.trim() ||
        form.jobAnalysisId ||
        (form.companyName.trim() && form.roleTitle.trim()),
    );
    if (!hasContext) {
      setGenError(t('coverLetters.contextValidationError'));
      return;
    }

    setGenerating(true);
    setGenError(null);
    const desiredAccent =
      companyAccent ??
      (form.selectedAccentOverride
        ? sanitizeHexColor(form.selectedAccentOverride, selectedTemplate.accentColor)
        : undefined);
    try {
      const created = await submitGenerateCoverLetter({
        cvId: form.cvId || undefined,
        templateId: form.selectedTemplateId,
        defaultTemplateAccent: selectedTemplate.accentColor,
        jobAnalysisId: form.jobAnalysisId || undefined,
        companyName: form.companyName.trim() || undefined,
        roleTitle: form.roleTitle.trim() || undefined,
        recipientName: form.recipientName.trim() || undefined,
        jobDescription: form.jobDescription.trim() || undefined,
        tone: form.tone || undefined,
        length: form.length,
        documentLocale: form.documentLocale || locale,
        desiredAccent,
        linkedApplicationId: form.linkedApplicationId,
        fallbackErrorMessage: t('coverLetters.generateFailedError'),
      });
      pushToast({
        title: t('coverLetters.generatedToastTitle'),
        description: t('coverLetters.generatedToastDesc', { title: created.title }),
        tone: 'success',
      });
      setGenOpen(false);
      navigate(`/cover-letters/${created.id}`);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : t('coverLetters.generateFailedError'));
    } finally {
      setGenerating(false);
    }
  };

  return {
    genOpen,
    setGenOpen,
    genError,
    generating,
    form,
    updateForm,
    selectedCv,
    selectedTemplate,
    companyAccent,
    effectiveSelectedAccent:
      companyAccent || form.selectedAccentOverride || selectedTemplate.accentColor,
    handleVacancyAnalysisComplete,
    openGenerateModal,
    handleGenerate,
  };
}

export type GenerateLetterModalController = ReturnType<typeof useGenerateLetterModal>;
