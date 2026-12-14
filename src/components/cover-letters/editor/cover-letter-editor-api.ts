import type {
  AIApplyMode,
  CoverLetter,
  CoverLetterContent,
  CoverLetterTone,
  CustomCoverLetterTemplate,
  CVDocument,
} from '@/types';
import type { AppLocale } from '@/lib/i18n';
import type { PendingAiDraft } from './types';

export interface CoverLetterEditorBundle {
  letter: CoverLetter;
  cvs: CVDocument[];
  customTemplates: CustomCoverLetterTemplate[];
  aiApplyMode: AIApplyMode;
}

/**
 * Fetches the cover letter, user CVs, custom templates, and AI settings in parallel.
 */
export async function fetchCoverLetterEditorBundle(
  id: string,
  notFoundFallback: string,
): Promise<CoverLetterEditorBundle> {
  const [letterRes, cvsRes, templatesRes, settingsRes] = await Promise.all([
    fetch(`/api/cover-letters/${id}`),
    fetch('/api/cvs'),
    fetch('/api/cover-letters/templates'),
    fetch('/api/settings'),
  ]);

  const letterJson = (await letterRes.json().catch(() => ({}))) as {
    coverLetter?: CoverLetter;
    error?: string;
  };
  if (!letterRes.ok) {
    throw new Error(letterJson.error || notFoundFallback);
  }
  const letter = letterJson.coverLetter ?? (letterJson as unknown as CoverLetter);

  let cvs: CVDocument[] = [];
  if (cvsRes.ok) {
    const cvsJson = (await cvsRes.json()) as { cvs?: CVDocument[] } | CVDocument[];
    cvs = Array.isArray(cvsJson) ? cvsJson : (cvsJson.cvs ?? []);
  }

  let customTemplates: CustomCoverLetterTemplate[] = [];
  if (templatesRes.ok) {
    const tplJson = (await templatesRes.json()) as {
      custom?: CustomCoverLetterTemplate[];
    };
    customTemplates = tplJson.custom ?? [];
  }

  let aiApplyMode: AIApplyMode = 'review';
  if (settingsRes.ok) {
    const settingsJson = (await settingsRes.json()) as {
      settings?: { aiApplyMode?: AIApplyMode };
    };
    const mode = settingsJson.settings?.aiApplyMode;
    if (mode === 'autopilot' || mode === 'review') {
      aiApplyMode = mode;
    }
  }

  return { letter, cvs, customTemplates, aiApplyMode };
}

/**
 * Persists cover letter edits via PATCH `/api/cover-letters/:id`.
 */
export async function patchCoverLetterApi(
  target: CoverLetter,
  fallbackError: string,
): Promise<void> {
  const res = await fetch(`/api/cover-letters/${target.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cvId: target.cvId,
      title: target.title,
      recipientName: target.recipientName,
      companyName: target.companyName,
      roleTitle: target.roleTitle,
      tone: target.tone,
      content: target.content,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
}

/**
 * Requests a dry-run AI polish draft styled to the selected template.
 */
export async function requestAiCoverLetterPolish(params: {
  letter: CoverLetter;
  templateId: string;
  templateName: string;
  locale: AppLocale;
  fallbackError: string;
}): Promise<PendingAiDraft> {
  const { letter } = params;
  const res = await fetch('/api/cover-letters/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cvId: letter.cvId || undefined,
      jobAnalysisId: letter.jobAnalysisId || undefined,
      templateId: params.templateId,
      companyName: letter.companyName || undefined,
      roleTitle: letter.roleTitle || undefined,
      recipientName: letter.recipientName || undefined,
      tone: letter.tone,
      documentLocale: letter.content.documentLocale ?? params.locale,
      dryRun: true,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    draft?: { content: CoverLetterContent; tone: CoverLetterTone };
    factualWarnings?: string[];
    mode?: 'llm' | 'deterministic-fallback';
    providerUsed?: string;
    error?: string;
  };
  if (!res.ok || !data.draft) {
    throw new Error(data.error || params.fallbackError);
  }

  return {
    content: data.draft.content,
    tone: data.draft.tone,
    templateName: params.templateName,
    factualWarnings: data.factualWarnings ?? [],
    mode: data.mode ?? 'deterministic-fallback',
    providerUsed: data.providerUsed ?? 'deterministic',
  };
}
