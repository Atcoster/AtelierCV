import type { CoverLetterTone, CustomCoverLetterTemplate } from '@/types';
import type { PreviewDraft } from './types';

interface TemplateRequestInput {
  prompt: string;
  targetRole: string;
  toneOverride: CoverLetterTone | '';
  fallbackError: string;
}

/**
 * Generates and persists a new custom cover letter template from a prompt.
 */
export async function generateAndSaveTemplateApi(
  input: TemplateRequestInput,
): Promise<CustomCoverLetterTemplate> {
  const res = await fetch('/api/cover-letters/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'generate',
      prompt: input.prompt.trim(),
      targetRole: input.targetRole.trim() || undefined,
      tone: input.toneOverride || undefined,
      save: true,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    template?: CustomCoverLetterTemplate;
    error?: string;
  };
  if (!res.ok || !data.template) {
    throw new Error(data.error || input.fallbackError);
  }
  return data.template;
}

/**
 * Requests an AI template preview draft without persisting it.
 */
export async function previewTemplateApi(
  input: TemplateRequestInput,
): Promise<PreviewDraft> {
  const res = await fetch('/api/cover-letters/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'preview',
      prompt: input.prompt.trim(),
      targetRole: input.targetRole.trim() || undefined,
      tone: input.toneOverride || undefined,
      save: false,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    generated?: PreviewDraft;
    error?: string;
  };
  if (!res.ok || !data.generated) {
    throw new Error(data.error || input.fallbackError);
  }
  return data.generated;
}

/**
 * Saves a previously previewed AI template draft to the user's custom templates.
 */
export async function savePreviewedTemplateApi(
  aiPreview: PreviewDraft,
  prompt: string,
  fallbackError: string,
): Promise<CustomCoverLetterTemplate> {
  const res = await fetch('/api/cover-letters/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'save',
      name: aiPreview.name,
      description: aiPreview.description,
      tone: aiPreview.tone,
      layoutStyle: aiPreview.layoutStyle,
      accentColor: aiPreview.accentColor,
      fontPairing: aiPreview.fontPairing,
      openingGuidance: aiPreview.openingGuidance,
      bodyGuidance: aiPreview.bodyGuidance,
      closingGuidance: aiPreview.closingGuidance,
      samplePrompt: prompt.trim().slice(0, 400),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    template?: CustomCoverLetterTemplate;
    error?: string;
  };
  if (!res.ok || !data.template) {
    throw new Error(data.error || fallbackError);
  }
  return data.template;
}
