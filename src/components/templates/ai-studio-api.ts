import type { CustomCVTemplate, CVDesignConfig, TemplateCategoryOption } from '@/types';
import type { AppLocale } from '@/lib/i18n';
import { mergeReferenceVisualHints, type ReferenceImageItem } from './reference-image-analyzer';
import type { GeneratedTemplateDraft } from './ai-studio-helpers';

export interface PolishTemplatePreviewResponse {
  designConfig: CVDesignConfig;
  fidelityScore?: number;
  baselineScore?: number;
  improved: boolean;
  skipped: boolean;
  skipReason?: string;
  mismatchNotes?: string[];
  providerUsed?: string;
  modelUsed?: string;
}

export async function requestGeneratedTemplatePreview({
  cleanPrompt,
  cleanRole,
  variationSeed,
  excludeBaseTemplateIds,
  referenceImages,
  signal,
  fallbackErrorMessage,
}: {
  cleanPrompt: string;
  cleanRole: string;
  variationSeed: number;
  excludeBaseTemplateIds: string[];
  referenceImages: ReferenceImageItem[];
  signal?: AbortSignal;
  fallbackErrorMessage: string;
}): Promise<GeneratedTemplateDraft> {
  const visualHints = mergeReferenceVisualHints(referenceImages, variationSeed);
  const res = await fetch('/api/templates/custom', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      action: 'generate',
      prompt: cleanPrompt || (cleanRole ? `${cleanRole} CV template` : ''),
      targetRole: cleanRole || undefined,
      variationSeed,
      excludeBaseTemplateIds,
      visualHints,
      referenceVisualHintsList:
        referenceImages.length >= 2 ? referenceImages.map((img) => img.visualHints) : undefined,
      referenceImages:
        referenceImages.length > 0
          ? referenceImages.map(({ mimeType, base64Data }) => ({ mimeType, base64Data }))
          : undefined,
      save: false,
    }),
  });

  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    preview?: {
      name: string;
      description: string;
      category: TemplateCategoryOption;
      baseTemplateId: string;
      designConfig: CVDesignConfig;
      samplePrompt: string;
    };
    mode?: 'llm' | 'deterministic-fallback';
    providerUsed?: string;
    modelUsed?: string;
    warnings?: string[];
  };

  if (!res.ok || !body.preview) {
    throw new Error(body.error || fallbackErrorMessage);
  }

  return {
    ...body.preview,
    mode: body.mode ?? 'deterministic-fallback',
    providerUsed: body.providerUsed ?? 'deterministic',
    modelUsed: body.modelUsed,
    warnings: body.warnings ?? [],
  };
}

export async function requestPolishTemplatePreview({
  designConfig,
  referenceImages,
  signal,
  fallbackErrorMessage,
}: {
  designConfig: CVDesignConfig;
  referenceImages: Array<Pick<ReferenceImageItem, 'mimeType' | 'base64Data'>>;
  signal?: AbortSignal;
  fallbackErrorMessage: string;
}): Promise<PolishTemplatePreviewResponse> {
  const payloadRefs = referenceImages.map(({ mimeType, base64Data }) => ({ mimeType, base64Data }));
  const res = await fetch('/api/templates/custom/polish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      designConfig,
      referenceImage: payloadRefs[0],
      referenceImages: payloadRefs,
    }),
  });

  const body = (await res.json().catch(() => ({}))) as Partial<PolishTemplatePreviewResponse> & {
    error?: string;
  };
  if (!res.ok || !body.designConfig) {
    throw new Error(body.error || fallbackErrorMessage);
  }

  return {
    designConfig: body.designConfig,
    fidelityScore: body.fidelityScore,
    baselineScore: body.baselineScore,
    improved: Boolean(body.improved),
    skipped: Boolean(body.skipped),
    skipReason: body.skipReason,
    mismatchNotes: body.mismatchNotes,
    providerUsed: body.providerUsed,
    modelUsed: body.modelUsed,
  };
}

export async function saveCustomTemplateDraft({
  draft,
  finalName,
  locale,
  prompt,
  fallbackErrorMessage,
}: {
  draft: GeneratedTemplateDraft;
  finalName: string;
  locale: AppLocale;
  prompt: string;
  fallbackErrorMessage: string;
}): Promise<CustomCVTemplate> {
  const res = await fetch('/api/templates/custom', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'save',
      name: finalName,
      description: draft.description,
      category: draft.category,
      baseTemplateId: draft.baseTemplateId,
      designConfig: {
        ...draft.designConfig,
        documentLocale: locale,
      },
      samplePrompt: draft.samplePrompt || prompt.trim(),
    }),
  });

  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    template?: CustomCVTemplate;
  };

  if (!res.ok || !body.template) {
    throw new Error(body.error || fallbackErrorMessage);
  }

  return body.template;
}
