import * as React from 'react';
import type { CoverLetterTone, CustomCoverLetterTemplate } from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { buildPreviewTemplateSpec } from '../preview/scaled-cover-letter-preview';
import { inferLiveMiniPreview } from './live-preview-inference';
import {
  generateAndSaveTemplateApi,
  previewTemplateApi,
  savePreviewedTemplateApi,
} from './template-studio-api';
import type { PreviewDraft, TemplateStudioBusyAction, VibeChip } from './types';

interface UseTemplateStudioOptions {
  open: boolean;
  onClose: () => void;
  onCreated: (template: CustomCoverLetterTemplate) => void;
}

/**
 * Encapsulates state, live inference, and API calls for the AI Template Studio modal.
 */
export function useTemplateStudio({ open, onClose, onCreated }: UseTemplateStudioOptions) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();

  const [prompt, setPrompt] = React.useState('');
  const [targetRole, setTargetRole] = React.useState('');
  const [toneOverride, setToneOverride] = React.useState<CoverLetterTone | ''>('');
  const [aiPreview, setAiPreview] = React.useState<PreviewDraft | null>(null);
  const [busyAction, setBusyAction] = React.useState<TemplateStudioBusyAction>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) {
      setError(null);
      setBusyAction(null);
    }
  }, [open]);

  const liveDraft = React.useMemo(
    () => aiPreview ?? inferLiveMiniPreview(prompt, toneOverride, t),
    [aiPreview, prompt, toneOverride, t],
  );

  const livePreviewSpec = React.useMemo(
    () =>
      buildPreviewTemplateSpec({
        id: 'ai-studio-live-preview',
        name: liveDraft.name,
        tone: liveDraft.tone,
        layoutStyle: liveDraft.layoutStyle,
        accentColor: liveDraft.accentColor,
        fontPairing: liveDraft.fontPairing,
      }),
    [liveDraft],
  );

  const finalizeCreated = (template: CustomCoverLetterTemplate, descKey: string) => {
    pushToast({
      title: t('coverLetters.templateSavedToastTitle'),
      description: t(descKey, { name: template.name }),
      tone: 'success',
    });
    onCreated(template);
    setPrompt('');
    setTargetRole('');
    setToneOverride('');
    setAiPreview(null);
    onClose();
  };

  const handleGenerateAndSave = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (busyAction) return;
    if (prompt.trim().length < 3) {
      setError(t('coverLetters.promptValidationError'));
      return;
    }

    setBusyAction('generate-save');
    setError(null);
    try {
      const template = await generateAndSaveTemplateApi({
        prompt,
        targetRole,
        toneOverride,
        fallbackError: t('coverLetters.generateTemplateError'),
      });
      finalizeCreated(template, 'coverLetters.templateSavedToastDesc');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('coverLetters.generateTemplateError'));
    } finally {
      setBusyAction(null);
    }
  };

  const handlePreviewOnly = async () => {
    if (busyAction) return;
    if (prompt.trim().length < 3) {
      setError(t('coverLetters.previewPromptError'));
      return;
    }

    setBusyAction('preview');
    setError(null);
    try {
      const generated = await previewTemplateApi({
        prompt,
        targetRole,
        toneOverride,
        fallbackError: t('coverLetters.previewTemplateError'),
      });
      setAiPreview(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('coverLetters.previewTemplateError'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSavePreviewed = async () => {
    if (!aiPreview || busyAction) return;
    setBusyAction('save');
    setError(null);
    try {
      const template = await savePreviewedTemplateApi(
        aiPreview,
        prompt,
        t('coverLetters.saveTemplateError'),
      );
      finalizeCreated(template, 'coverLetters.templateAddedToastDesc');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('coverLetters.saveTemplateError'));
    } finally {
      setBusyAction(null);
    }
  };

  const applyVibeChip = (chip: VibeChip) => {
    setPrompt(t(chip.promptKey));
    setToneOverride(chip.tone);
    setAiPreview(null);
    setError(null);
  };

  return {
    locale,
    prompt,
    targetRole,
    toneOverride,
    aiPreview,
    busyAction,
    error,
    liveDraft,
    livePreviewSpec,
    setPrompt: (value: string) => {
      setPrompt(value);
      if (aiPreview) setAiPreview(null);
    },
    setTargetRole: (value: string) => {
      setTargetRole(value);
      if (aiPreview) setAiPreview(null);
    },
    setToneOverride: (value: CoverLetterTone | '') => {
      setToneOverride(value);
      if (aiPreview) setAiPreview(null);
    },
    applyVibeChip,
    handleGenerateAndSave,
    handlePreviewOnly,
    handleSavePreviewed,
  };
}
