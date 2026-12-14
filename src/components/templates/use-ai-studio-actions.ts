import * as React from 'react';
import { requestGeneratedTemplatePreview } from './ai-studio-api';
import { detectDensity, type GeneratedTemplateDraft } from './ai-studio-helpers';
import {
  appendVariationVersion,
  isAbortError,
  replaceActiveVersionDraft,
  runDeepPolishAction,
  runSaveDraftAction,
  type StudioDraftVersion,
  type StudioVersionState,
  type UseAiStudioAsyncActionsArgs,
} from './ai-studio-version-helpers';
import type { ReferenceImageItem } from './reference-image-analyzer';
import { waitCloneCalibrationWindow } from './use-clone-stage-progress';

export type { StudioDraftVersion, StudioVersionState };

export function useAiStudioAsyncActions({
  locale, t, pushToast, prompt, targetRole, referenceImages, draft, templateName,
  generating, polishing, savingMode, setDraft, setTemplateName, setDensity, setSelectedPaletteId,
  setPaletteGroup, setGenerating, setPolishing, setSavingMode, setError, setVersionState,
  onClose, onSaved, onSavedAndUse,
}: UseAiStudioAsyncActionsArgs) {
  const lastPromptRef = React.useRef<{ prompt: string; role: string } | null>(null);
  const seenBaseIdsRef = React.useRef<string[]>([]);
  const variationCountRef = React.useRef<number>(0);
  const contextSignatureRef = React.useRef<string>('');
  const genSeqRef = React.useRef<number>(0);
  const abortControllerRef = React.useRef<AbortController | null>(null);

  const abortActiveRequest = React.useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, []);

  const nextAbortSignal = React.useCallback((): AbortSignal => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    return controller.signal;
  }, []);

  React.useEffect(() => () => abortActiveRequest(), [abortActiveRequest]);

  const applyDraftToStudio = React.useCallback(
    (nextDraft: GeneratedTemplateDraft, overrideName?: string) => {
      setDraft(nextDraft);
      setTemplateName(overrideName ?? nextDraft.name);
      setDensity(detectDensity(nextDraft.designConfig));
      setSelectedPaletteId(null);
      setPaletteGroup('all');
    },
    [setDraft, setTemplateName, setDensity, setSelectedPaletteId, setPaletteGroup],
  );

  const resetVariationTracking = React.useCallback((signature = '') => {
    seenBaseIdsRef.current = [];
    variationCountRef.current = 0;
    contextSignatureRef.current = signature;
  }, []);

  const resetDraftAndVersions = React.useCallback(() => {
    genSeqRef.current += 1;
    abortActiveRequest();
    resetVariationTracking('');
    lastPromptRef.current = null;
    setGenerating(false);
    setPolishing(false);
    setDraft(null);
    setTemplateName('');
    setDensity('balanced');
    setPaletteGroup('all');
    setSelectedPaletteId(null);
    setVersionState({ items: [], activeIdx: 0 });
    setError(null);
  }, [abortActiveRequest, resetVariationTracking, setGenerating, setPolishing, setDraft, setTemplateName, setDensity, setPaletteGroup, setSelectedPaletteId, setVersionState, setError]);

  const generatePreview = async (
    promptText: string,
    roleText?: string,
    options?: { forceRegenerate?: boolean; overrideImages?: ReferenceImageItem[] },
  ) => {
    const activeImages = options?.overrideImages ?? referenceImages;
    const cleanPrompt = promptText.trim();
    const cleanRole = (roleText ?? targetRole).trim();
    if (!cleanPrompt && !cleanRole && activeImages.length === 0) {
      setError(t('templates.aiStudio.errEmptyPrompt'));
      return;
    }
    const signature = `${cleanPrompt}::${cleanRole}::${activeImages.map((img) => img.id).join(',')}`;
    const isSameContext = signature === contextSignatureRef.current;
    if (options?.forceRegenerate) variationCountRef.current += 1;
    else if (!isSameContext || options?.forceRegenerate === false) resetVariationTracking(signature);

    const seed = variationCountRef.current;
    const seq = ++genSeqRef.current;
    const signal = nextAbortSignal();
    lastPromptRef.current = { prompt: cleanPrompt, role: cleanRole };
    setGenerating(true);
    setError(null);
    try {
      const [nextDraft] = await Promise.all([
        requestGeneratedTemplatePreview({
          cleanPrompt, cleanRole, variationSeed: seed,
          excludeBaseTemplateIds: seenBaseIdsRef.current.slice(-24),
          referenceImages: activeImages, signal,
          fallbackErrorMessage: t('templates.aiStudio.errGenerateFailed'),
        }),
        waitCloneCalibrationWindow(activeImages.length > 0),
      ]);
      if (seq !== genSeqRef.current || signal.aborted) return;
      if (!seenBaseIdsRef.current.includes(nextDraft.baseTemplateId)) {
        seenBaseIdsRef.current = [...seenBaseIdsRef.current, nextDraft.baseTemplateId].slice(-30);
      }
      contextSignatureRef.current = signature;
      applyDraftToStudio(nextDraft);
      setVersionState((prev) =>
        seed === 0
          ? {
              items: [{
                version: 1,
                isExactClone: activeImages.length === 1,
                isMultiImageFusion: activeImages.length >= 2,
                draft: nextDraft,
                name: nextDraft.name,
              }],
              activeIdx: 0,
            }
          : appendVariationVersion(prev, nextDraft),
      );
    } catch (err) {
      if (seq === genSeqRef.current && !isAbortError(err)) {
        setError(err instanceof Error ? err.message : t('templates.aiStudio.errGenerateFailed'));
      }
    } finally {
      if (seq === genSeqRef.current) setGenerating(false);
    }
  };

  const handleDeepPolish = async () => {
    if (!draft || referenceImages.length === 0 || generating || polishing || savingMode) return;
    const seq = ++genSeqRef.current;
    const signal = nextAbortSignal();
    setPolishing(true);
    setError(null);
    try {
      const { nextDraft, improved } = await runDeepPolishAction({ draft, referenceImages, signal, t });
      if (seq !== genSeqRef.current || signal.aborted) return;
      setDraft(nextDraft);
      setVersionState((prev) => replaceActiveVersionDraft(prev, nextDraft));
      pushToast({ title: t(improved ? 'templates.aiStudio.polishImprovedToast' : 'templates.aiStudio.polishKeptBestToast'), tone: improved ? 'success' : 'info' });
    } catch (err) {
      if (seq === genSeqRef.current && !isAbortError(err)) {
        setError(err instanceof Error ? err.message : t('templates.aiStudio.errPolishFailed'));
      }
    } finally {
      if (seq === genSeqRef.current) setPolishing(false);
    }
  };

  const handleSave = async (andUse: boolean) => {
    if (!draft || generating || polishing || savingMode) return;
    const finalName = templateName.trim() || draft.name;
    if (!finalName) { setError(t('templates.aiStudio.errNameRequired')); return; }
    setSavingMode(andUse ? 'use' : 'save');
    setError(null);
    try {
      await runSaveDraftAction({ draft, finalName, locale, prompt, andUse, t, pushToast, onClose, onSaved, onSavedAndUse });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('templates.aiStudio.errSaveFailed'));
    } finally {
      setSavingMode(null);
    }
  };

  return {
    lastPromptRef, contextSignatureRef, applyDraftToStudio,
    resetVariationTracking, resetDraftAndVersions, generatePreview, handleDeepPolish, handleSave,
  };
}
