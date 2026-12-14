import type * as React from 'react';
import type { CustomCVTemplate } from '@/types';
import type { AppLocale } from '@/lib/i18n';
import type { ToastInput } from '@/components/ui';
import type { CVColorPaletteGroup } from '@/lib/templates';
import { requestPolishTemplatePreview, saveCustomTemplateDraft } from './ai-studio-api';
import type { DensityLevel, GeneratedTemplateDraft } from './ai-studio-helpers';
import type { ReferenceImageItem } from './reference-image-analyzer';

export interface UseAiStudioAsyncActionsArgs {
  locale: AppLocale;
  t: (key: string, params?: Record<string, string | number>) => string;
  pushToast: (toast: ToastInput) => void;
  prompt: string;
  targetRole: string;
  referenceImages: ReferenceImageItem[];
  draft: GeneratedTemplateDraft | null;
  templateName: string;
  generating: boolean;
  polishing: boolean;
  savingMode: 'save' | 'use' | null;
  setDraft: React.Dispatch<React.SetStateAction<GeneratedTemplateDraft | null>>;
  setTemplateName: (name: string) => void;
  setDensity: (d: DensityLevel) => void;
  setSelectedPaletteId: (id: string | null) => void;
  setPaletteGroup: (g: 'all' | CVColorPaletteGroup) => void;
  setGenerating: (v: boolean) => void;
  setPolishing: (v: boolean) => void;
  setSavingMode: (v: 'save' | 'use' | null) => void;
  setError: (e: string | null) => void;
  setVersionState: React.Dispatch<React.SetStateAction<StudioVersionState>>;
  onClose: () => void;
  onSaved: (template: CustomCVTemplate) => void;
  onSavedAndUse: (template: CustomCVTemplate) => void | Promise<void>;
}

export interface StudioDraftVersion {
  version: number;
  isExactClone: boolean;
  isMultiImageFusion?: boolean;
  draft: GeneratedTemplateDraft;
  name: string;
}

export interface StudioVersionState {
  items: StudioDraftVersion[];
  activeIdx: number;
}

export function appendVariationVersion(
  prev: StudioVersionState,
  nextDraft: GeneratedTemplateDraft,
): StudioVersionState {
  const entry: StudioDraftVersion = {
    version: (prev.items[prev.items.length - 1]?.version ?? prev.items.length) + 1,
    isExactClone: false,
    draft: nextDraft,
    name: nextDraft.name,
  };
  const nextItems =
    prev.items.length === 0
      ? [entry]
      : prev.items.length >= 8
        ? [prev.items[0]!, ...prev.items.slice(2), entry]
        : [...prev.items, entry];
  return { items: nextItems, activeIdx: nextItems.length - 1 };
}

export function replaceActiveVersionDraft(
  prev: StudioVersionState,
  nextDraft: GeneratedTemplateDraft,
): StudioVersionState {
  if (!prev.items[prev.activeIdx]) return prev;
  return {
    ...prev,
    items: prev.items.map((item, idx) =>
      idx === prev.activeIdx ? { ...item, draft: nextDraft } : item,
    ),
  };
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

export async function runDeepPolishAction(params: {
  draft: GeneratedTemplateDraft;
  referenceImages: ReferenceImageItem[];
  signal: AbortSignal;
  t: (key: string, params?: Record<string, string | number>) => string;
}): Promise<{ nextDraft: GeneratedTemplateDraft; improved: boolean }> {
  const res = await requestPolishTemplatePreview({
    designConfig: params.draft.designConfig,
    referenceImages: params.referenceImages,
    signal: params.signal,
    fallbackErrorMessage: params.t('templates.aiStudio.errPolishFailed'),
  });
  return {
    nextDraft: {
      ...params.draft,
      designConfig: res.designConfig,
      fidelityScore: res.fidelityScore ?? params.draft.fidelityScore,
    },
    improved: res.improved,
  };
}

export async function runSaveDraftAction(params: {
  draft: GeneratedTemplateDraft;
  finalName: string;
  locale: AppLocale;
  prompt: string;
  andUse: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
  pushToast: (toast: ToastInput) => void;
  onClose: () => void;
  onSaved: (template: CustomCVTemplate) => void;
  onSavedAndUse: (template: CustomCVTemplate) => void | Promise<void>;
}): Promise<void> {
  const saved = await saveCustomTemplateDraft({
    draft: params.draft,
    finalName: params.finalName,
    locale: params.locale,
    prompt: params.prompt,
    fallbackErrorMessage: params.t('templates.aiStudio.errSaveFailed'),
  });
  params.pushToast({
    title: params.t('templates.aiStudio.toastSavedTitle'),
    description: params.t('templates.aiStudio.toastSavedDesc', { name: saved.name }),
    tone: 'success',
  });
  if (params.andUse) {
    await params.onSavedAndUse(saved);
  } else {
    params.onSaved(saved);
    params.onClose();
  }
}
