import * as React from 'react';
import type { CustomCVTemplate } from '@/types';
import type { CVColorPaletteGroup, CVColorPalettePreset } from '@/lib/templates';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/ui';
import { MAX_REFERENCE_IMAGES, type ReferenceImageItem } from './reference-image-analyzer';
import { applyPaletteToDraft, applyCustomColorToDraft, applyFontPairToDraft, applySingleFontToDraft, useReferenceImagePaste } from './ai-studio-draft-updaters';
import { applyDensityTweaks, buildQuickFontPairings, findActivePalette, type DensityLevel, type GeneratedTemplateDraft } from './ai-studio-helpers';
import { useAiStudioAsyncActions, type StudioDraftVersion, type StudioVersionState } from './use-ai-studio-actions';
import { useCloneStageProgress } from './use-clone-stage-progress';

export type { StudioDraftVersion };

export function useAiTemplateStudio(params: {
  open: boolean;
  onClose: () => void;
  onSaved: (template: CustomCVTemplate) => void;
  onSavedAndUse: (template: CustomCVTemplate) => void | Promise<void>;
}) {
  const { open, onClose, onSaved, onSavedAndUse } = params;
  const { pushToast } = useToast();
  const { locale, t } = useI18n();
  const quickFontPairings = React.useMemo(() => buildQuickFontPairings(t), [t]);

  const [prompt, setPrompt] = React.useState('');
  const [targetRole, setTargetRole] = React.useState('');
  const [referenceImages, setReferenceImages] = React.useState<ReferenceImageItem[]>([]);
  const [draft, setDraft] = React.useState<GeneratedTemplateDraft | null>(null);
  const [templateName, setTemplateName] = React.useState('');
  const [density, setDensity] = React.useState<DensityLevel>('balanced');
  const [paletteGroup, setPaletteGroup] = React.useState<'all' | CVColorPaletteGroup>('all');
  const [selectedPaletteId, setSelectedPaletteId] = React.useState<string | null>(null);
  const [generating, setGenerating] = React.useState(false);
  const [polishing, setPolishing] = React.useState(false);
  const [savingMode, setSavingMode] = React.useState<'save' | 'use' | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [versionState, setVersionState] = React.useState<StudioVersionState>({ items: [], activeIdx: 0 });
  const cloneStage = useCloneStageProgress(generating, referenceImages.length > 0);

  const liveRef = React.useRef({ prompt, targetRole, referenceImages, savingMode });
  liveRef.current = { prompt, targetRole, referenceImages, savingMode };
  const wasOpenRef = React.useRef(open);

  const {
    lastPromptRef, contextSignatureRef, applyDraftToStudio,
    resetVariationTracking, resetDraftAndVersions, generatePreview, handleDeepPolish, handleSave,
  } = useAiStudioAsyncActions({
    locale, t, pushToast, prompt, targetRole, referenceImages, draft, templateName,
    generating, polishing, savingMode, setDraft, setTemplateName, setDensity, setSelectedPaletteId,
    setPaletteGroup, setGenerating, setPolishing, setSavingMode, setError, setVersionState,
    onClose, onSaved, onSavedAndUse,
  });

  React.useEffect(() => {
    if (open) {
      setError(null);
      setSavingMode(null);
    } else if (wasOpenRef.current) {
      resetDraftAndVersions();
      lastPromptRef.current = null;
      liveRef.current = { prompt: '', targetRole: '', referenceImages: [], savingMode: null };
      setPrompt(''); setTargetRole(''); setReferenceImages([]); setSavingMode(null);
    }
    wasOpenRef.current = open;
  }, [open, resetDraftAndVersions, lastPromptRef]);

  const triggerAutoClone = (nextImages: ReferenceImageItem[]) => {
    const cleanPrompt = liveRef.current.prompt;
    const cleanRole = liveRef.current.targetRole;
    const sig = `${cleanPrompt.trim()}::${cleanRole.trim()}::${nextImages.map((img) => img.id).join(',')}`;
    resetVariationTracking(sig);
    void generatePreview(cleanPrompt, cleanRole, { forceRegenerate: false, overrideImages: nextImages });
  };

  const triggerAutoCloneRef = React.useRef(triggerAutoClone);
  triggerAutoCloneRef.current = triggerAutoClone;

  const handleReferenceImagesChange = (nextImages: ReferenceImageItem[]) => {
    const prev = liveRef.current.referenceImages;
    const changed =
      nextImages.length !== prev.length || nextImages.some((img) => !prev.some((p) => p.id === img.id));
    liveRef.current.referenceImages = nextImages;
    setReferenceImages(nextImages);
    if (nextImages.length === 0) {
      resetDraftAndVersions();
      return;
    }
    if (changed) triggerAutoClone(nextImages);
  };

  const handlePastedImages = React.useCallback(
    (parsed: ReferenceImageItem[]) => {
      if (liveRef.current.savingMode || parsed.length === 0) return;
      const prev = liveRef.current.referenceImages;
      const nextImages = [...prev, ...parsed].slice(0, MAX_REFERENCE_IMAGES);
      if (nextImages.length <= prev.length) {
        setError(t('templates.aiStudio.refImagesLimitError', { max: MAX_REFERENCE_IMAGES }));
        return;
      }
      liveRef.current.referenceImages = nextImages;
      setReferenceImages(nextImages);
      triggerAutoCloneRef.current(nextImages);
    },
    [t],
  );

  const handlePasteError = React.useCallback(() => setError(t('templates.aiStudio.refImagesTypeError')), [t]);
  useReferenceImagePaste({ open, onImagesAdded: handlePastedImages, onError: handlePasteError });

  const selectVersion = React.useCallback(
    (idx: number) => {
      const entry = versionState.items[idx];
      if (!entry || generating || polishing || savingMode) return;
      setVersionState((prev) => ({ ...prev, activeIdx: idx }));
      applyDraftToStudio(entry.draft, entry.name);
      setError(null);
    },
    [applyDraftToStudio, generating, polishing, savingMode, versionState.items],
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (generating || polishing || savingMode) return;
    const sig = `${prompt.trim()}::${targetRole.trim()}::${referenceImages.map((img) => img.id).join(',')}`;
    const forceRegen = draft !== null && (referenceImages.length > 0 || sig === contextSignatureRef.current);
    void generatePreview(prompt, targetRole, { forceRegenerate: forceRegen });
  };

  const handlePaletteSelect = (palette: CVColorPalettePreset) => {
    if (!draft) return;
    setSelectedPaletteId(palette.id);
    setDraft(applyPaletteToDraft(draft, palette));
  };

  const handleCustomColorChange = (field: 'primary' | 'accent', hex: string) => {
    if (!draft) return;
    setSelectedPaletteId(null);
    setDraft(applyCustomColorToDraft(draft, field, hex));
  };

  const handleFontPairChange = (pairId: string) => {
    if (!draft) return;
    const pair = quickFontPairings.find((p) => p.id === pairId);
    if (pair) setDraft(applyFontPairToDraft(draft, pair));
  };

  const handleSingleFontChange = (field: 'headingFont' | 'bodyFont', font: string) => {
    if (!draft) return;
    setDraft(applySingleFontToDraft(draft, field, font));
  };

  const handleDensityChange = (nextDensity: DensityLevel) => {
    setDensity(nextDensity);
    if (draft) setDraft({ ...draft, designConfig: applyDensityTweaks(draft.designConfig, nextDensity) });
  };

  const activeFontPairId = React.useMemo(() => {
    if (!draft) return '';
    return quickFontPairings.find(
      (p) => p.headingFont === draft.designConfig.typography.headingFont && p.bodyFont === draft.designConfig.typography.bodyFont,
    )?.id ?? 'custom';
  }, [draft, quickFontPairings]);

  const activePalette = React.useMemo(() => findActivePalette(draft, selectedPaletteId), [draft, selectedPaletteId]);

  return {
    quickFontPairings, prompt, setPrompt, targetRole, referenceImages,
    handleReferenceImagesChange, draft, templateName, setTemplateName, density,
    paletteGroup, setPaletteGroup, generating, polishing, cloneStage, savingMode,
    busy: generating || polishing || savingMode !== null,
    error, setError, lastPrompt: lastPromptRef.current, activeFontPairId, activePalette,
    versions: versionState.items, activeVersionIdx: versionState.activeIdx, selectVersion,
    generatePreview, handleDeepPolish, handleFormSubmit, handlePaletteSelect,
    handleCustomColorChange, handleFontPairChange, handleSingleFontChange, handleDensityChange, handleSave,
  };
}
