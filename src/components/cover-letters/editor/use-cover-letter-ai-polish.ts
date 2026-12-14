import * as React from 'react';
import type { AIApplyMode, CoverLetter } from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CoverLetterTemplate } from '@/lib/templates/cover-letter-templates';
import { requestAiCoverLetterPolish } from './cover-letter-editor-api';
import type { EditorSaveStatus, PendingAiDraft, UndoSnapshot } from './types';

interface UseCoverLetterAiPolishOptions {
  letter: CoverLetter | null;
  setLetter: React.Dispatch<React.SetStateAction<CoverLetter | null>>;
  setDirty: React.Dispatch<React.SetStateAction<boolean>>;
  setSaveStatus: React.Dispatch<React.SetStateAction<EditorSaveStatus>>;
  activeTemplate: CoverLetterTemplate;
  persistLetter: (target: CoverLetter, showToast?: boolean) => Promise<void>;
  initialAiApplyMode: AIApplyMode;
}

/**
 * Handles AI polish, review vs autopilot apply mode, and 1-click undo state.
 */
export function useCoverLetterAiPolish({
  letter,
  setLetter,
  setDirty,
  setSaveStatus,
  activeTemplate,
  persistLetter,
  initialAiApplyMode,
}: UseCoverLetterAiPolishOptions) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();

  const [aiApplyMode, setAiApplyMode] = React.useState<AIApplyMode>(initialAiApplyMode);
  const [polishing, setPolishing] = React.useState(false);
  const [polishError, setPolishError] = React.useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = React.useState<PendingAiDraft | null>(null);
  const [undoSnapshot, setUndoSnapshot] = React.useState<UndoSnapshot | null>(null);

  React.useEffect(() => {
    setAiApplyMode(initialAiApplyMode);
  }, [initialAiApplyMode]);

  const fetchAiApplyMode = React.useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (!res.ok) return;
      const json = (await res.json()) as { settings?: { aiApplyMode?: AIApplyMode } };
      const mode = json.settings?.aiApplyMode;
      if (mode === 'autopilot' || mode === 'review') {
        setAiApplyMode(mode);
      }
    } catch {
      // keep safe default
    }
  }, []);

  React.useEffect(() => {
    const handleSettingsUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ aiApplyMode?: AIApplyMode } | undefined>).detail;
      if (detail?.aiApplyMode === 'autopilot' || detail?.aiApplyMode === 'review') {
        setAiApplyMode(detail.aiApplyMode);
      } else {
        void fetchAiApplyMode();
      }
    };
    window.addEventListener('atelier:ai-settings-updated', handleSettingsUpdated);
    return () => {
      window.removeEventListener('atelier:ai-settings-updated', handleSettingsUpdated);
    };
  }, [fetchAiApplyMode]);

  const applyDraftToLetter = React.useCallback(
    (draft: PendingAiDraft, saveImmediately: boolean) => {
      if (!letter) return;
      const previousSnapshot = structuredClone(letter);
      const nextLetter: CoverLetter = {
        ...letter,
        tone: draft.tone,
        content: {
          ...letter.content,
          ...draft.content,
          documentLocale: letter.content.documentLocale ?? 'en',
          templateId: activeTemplate.id,
          accentColor: activeTemplate.accentColor,
        },
      };
      setLetter(nextLetter);
      setUndoSnapshot({ letter: previousSnapshot, templateName: draft.templateName });
      setPendingDraft(null);
      if (saveImmediately) {
        void persistLetter(nextLetter, false);
      } else {
        setDirty(true);
        setSaveStatus('dirty');
      }
    },
    [
      letter,
      activeTemplate.id,
      activeTemplate.accentColor,
      setLetter,
      persistLetter,
      setDirty,
      setSaveStatus,
    ],
  );

  const handleUndoPolish = () => {
    if (!undoSnapshot) return;
    const restored = undoSnapshot.letter;
    setLetter(restored);
    setUndoSnapshot(null);
    void persistLetter(restored, false);
    pushToast({
      title: t('coverLetters.undoRestoredTitle'),
      description: t('coverLetters.undoRestoredDesc'),
      tone: 'info',
    });
  };

  const handleAiPolishWithTemplate = async () => {
    if (!letter || polishing) return;
    setPolishing(true);
    setPolishError(null);
    try {
      const draft = await requestAiCoverLetterPolish({
        letter,
        templateId: activeTemplate.id,
        templateName: activeTemplate.name,
        locale,
        fallbackError: t('coverLetters.polishErrorFallback'),
      });

      if (aiApplyMode === 'autopilot') {
        applyDraftToLetter(draft, true);
        pushToast({
          title: t('coverLetters.polishedToastTitle', { template: activeTemplate.name }),
          description: t('coverLetters.polishedToastDesc'),
          tone: 'success',
        });
      } else {
        setPendingDraft(draft);
        pushToast({
          title: t('coverLetters.draftReadyToastTitle'),
          description: t('coverLetters.draftReadyToastDesc', {
            template: activeTemplate.name,
          }),
          tone: 'info',
        });
      }
    } catch (err) {
      setPolishError(
        err instanceof Error ? err.message : t('coverLetters.polishErrorFallback'),
      );
    } finally {
      setPolishing(false);
    }
  };

  return {
    aiApplyMode,
    polishing,
    polishError,
    pendingDraft,
    setPendingDraft,
    undoSnapshot,
    setUndoSnapshot,
    applyDraftToLetter,
    handleUndoPolish,
    handleAiPolishWithTemplate,
  };
}
