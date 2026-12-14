import type { CoverLetter, CoverLetterTone, CVDocument } from '@/types';
import type { AppLocale } from '@/lib/i18n';
import type { GenerateLetterFormState } from './types';

export interface GenerateCoverLetterParams {
  cvId?: string;
  templateId: string;
  defaultTemplateAccent: string;
  jobAnalysisId?: string;
  companyName?: string;
  roleTitle?: string;
  recipientName?: string;
  jobDescription?: string;
  tone?: CoverLetterTone;
  length: 'short' | 'standard' | 'detailed';
  documentLocale: AppLocale;
  desiredAccent?: string;
  linkedApplicationId: string | null;
  fallbackErrorMessage: string;
}

/**
 * Builds the default state for the Generate Cover Letter modal form.
 */
export function createInitialGenerateLetterForm(locale: AppLocale): GenerateLetterFormState {
  return {
    cvId: '',
    selectedTemplateId: 'editorial-classic',
    selectedAccentOverride: null,
    linkedApplicationId: null,
    jobAnalysisId: '',
    vacancyAnalysis: null,
    useCompanyDesign: true,
    companyName: '',
    roleTitle: '',
    recipientName: '',
    jobDescription: '',
    tone: '',
    length: 'standard',
    documentLocale: locale,
    showAdvanced: false,
  };
}

/**
 * Reads optional tracker prefill parameters from `window.location.search` and merges
 * them into the current form state, returning `null` if no prefill params exist.
 */
export function buildPrefilledFormFromQuery(
  prev: GenerateLetterFormState,
  cvs: CVDocument[],
  locale: AppLocale,
): GenerateLetterFormState | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const companyName = params.get('company')?.trim() ?? '';
  const roleTitle = params.get('role')?.trim() ?? '';
  const cvId = params.get('cvId')?.trim() ?? '';
  const applicationId = params.get('applicationId')?.trim() ?? '';
  const templateId = params.get('templateId')?.trim() ?? '';

  if (!companyName && !roleTitle && !cvId && !applicationId && !templateId) {
    return null;
  }

  const nextCvId =
    cvId && cvs.some((c) => c.id === cvId) ? cvId : prev.cvId || cvs[0]?.id || '';

  return {
    ...prev,
    companyName: companyName || prev.companyName,
    roleTitle: roleTitle || prev.roleTitle,
    cvId: nextCvId,
    linkedApplicationId: applicationId || prev.linkedApplicationId,
    selectedTemplateId: templateId || prev.selectedTemplateId,
    documentLocale: locale,
    showAdvanced: Boolean(companyName || roleTitle),
  };
}

/**
 * Generates a new cover letter via the API, ensures custom accent persistence,
 * and links the created letter to an application record when launched from the tracker.
 */
export async function submitGenerateCoverLetter(
  params: GenerateCoverLetterParams,
): Promise<CoverLetter> {
  const res = await fetch('/api/cover-letters/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cvId: params.cvId || undefined,
      templateId: params.templateId,
      jobAnalysisId: params.jobAnalysisId || undefined,
      companyName: params.companyName || undefined,
      roleTitle: params.roleTitle || undefined,
      recipientName: params.recipientName || undefined,
      jobDescription: params.jobDescription || undefined,
      tone: params.tone || undefined,
      length: params.length,
      documentLocale: params.documentLocale,
      accentColor: params.desiredAccent,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    coverLetter?: CoverLetter;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || params.fallbackErrorMessage);
  }

  const created = data.coverLetter ?? (data as unknown as CoverLetter);

  if (
    params.desiredAccent &&
    params.desiredAccent.toUpperCase() !==
      (created.content.accentColor ?? params.defaultTemplateAccent).toUpperCase()
  ) {
    await fetch(`/api/cover-letters/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: { ...created.content, accentColor: params.desiredAccent },
      }),
    }).catch(() => undefined);
  }

  if (params.linkedApplicationId) {
    await fetch(`/api/applications/${encodeURIComponent(params.linkedApplicationId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coverLetterId: created.id }),
    }).catch(() => undefined);
  }

  return created;
}
