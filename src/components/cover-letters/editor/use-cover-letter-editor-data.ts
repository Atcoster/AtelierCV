import * as React from 'react';
import type {
  AIApplyMode,
  CoverLetter,
  CustomCoverLetterTemplate,
  CVDocument,
} from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  buildDesignConfigForCoverLetterTemplate,
  buildMatchedCvCoverLetterDesign,
  getLocalizedCoverLetterLayoutLabel,
  resolveCoverLetterTemplate,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { mergeCoverLetterTemplates } from '../shared/cover-letter-helpers';
import {
  fetchCoverLetterEditorBundle,
  patchCoverLetterApi,
} from './cover-letter-editor-api';
import type { EditorSaveStatus } from './types';
import { useCoverLetterHistory } from './use-cover-letter-history';

/**
 * Manages cover letter loading, autosave, undo/redo, and 1:1 CV <-> cover letter design sync.
 */
export function useCoverLetterEditorData(id: string) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();

  const [cvs, setCvs] = React.useState<CVDocument[]>([]);
  const [customTemplates, setCustomTemplates] = React.useState<CustomCoverLetterTemplate[]>([]);
  const [initialAiApplyMode, setInitialAiApplyMode] = React.useState<AIApplyMode>('review');
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState<EditorSaveStatus>('saved');
  const [matchLinkedCvTheme, setMatchLinkedCvTheme] = React.useState(true);

  const history = useCoverLetterHistory(setDirty, setSaveStatus);
  const { letter, setLetter, resetHistory, updateLetter } = history;

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const bundle = await fetchCoverLetterEditorBundle(
        id,
        t('coverLetters.notFoundError'),
      );
      resetHistory(bundle.letter);
      setCvs(bundle.cvs);
      setCustomTemplates(bundle.customTemplates);
      setInitialAiApplyMode(bundle.aiApplyMode);
      setDirty(false);
      setSaveStatus('saved');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('coverLetters.loadSingleError'));
    } finally {
      setLoading(false);
    }
  }, [id, resetHistory, t]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const persistLetter = React.useCallback(
    async (target: CoverLetter, showToast = false) => {
      setSaveStatus('saving');
      try {
        await patchCoverLetterApi(target, t('coverLetters.saveFailedDesc'));
        setDirty(false);
        setSaveStatus('saved');
        if (showToast) {
          pushToast({ title: t('coverLetters.savedToastTitle'), tone: 'success' });
        }
      } catch (err) {
        setSaveStatus('error');
        pushToast({
          title: t('coverLetters.saveFailedTitle'),
          description: err instanceof Error ? err.message : t('coverLetters.saveFailedDesc'),
          tone: 'error',
        });
      }
    },
    [pushToast, t],
  );

  React.useEffect(() => {
    if (!dirty || !letter) return;
    const timer = setTimeout(() => {
      void persistLetter(letter, false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [dirty, letter, persistLetter]);

  React.useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty || saveStatus === 'saving' || saveStatus === 'dirty' || saveStatus === 'error') {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty, saveStatus]);

  const allTemplates = React.useMemo(
    () => mergeCoverLetterTemplates(customTemplates, locale),
    [customTemplates, locale],
  );
  const activeTemplate = React.useMemo(
    () => resolveCoverLetterTemplate(letter?.content.templateId, customTemplates, locale),
    [letter?.content.templateId, customTemplates, locale],
  );
  const activeLayoutLabel = getLocalizedCoverLetterLayoutLabel(activeTemplate.layoutStyle, locale);
  const linkedCv = letter?.cvId ? cvs.find((c) => c.id === letter.cvId) : undefined;
  const isMirroringLinkedCv = Boolean(linkedCv && matchLinkedCvTheme);

  const previewDesign = React.useMemo(
    () =>
      isMirroringLinkedCv && linkedCv
        ? buildMatchedCvCoverLetterDesign(linkedCv.designConfig, letter?.content.accentColor)
        : buildDesignConfigForCoverLetterTemplate(
            activeTemplate,
            linkedCv?.designConfig,
            letter?.content.accentColor,
          ),
    [activeTemplate, isMirroringLinkedCv, linkedCv, letter?.content.accentColor],
  );

  const handleSelectTemplate = React.useCallback(
    (tpl: CoverLetterTemplate) => {
      setMatchLinkedCvTheme(false);
      updateLetter((prev) => ({
        ...prev,
        content: { ...prev.content, templateId: tpl.id, accentColor: tpl.accentColor },
      }));
    },
    [updateLetter],
  );

  return {
    letter,
    setLetter,
    cvs,
    customTemplates,
    setCustomTemplates,
    initialAiApplyMode,
    loading,
    loadError,
    dirty,
    setDirty,
    saveStatus,
    setSaveStatus,
    loadData,
    persistLetter,
    updateLetter,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    handleUndo: history.handleUndo,
    handleRedo: history.handleRedo,
    allTemplates,
    activeTemplate,
    activeLayoutLabel,
    linkedCv,
    isMirroringLinkedCv,
    setMatchLinkedCvTheme,
    previewDesign,
    handleSelectTemplate,
  };
}
