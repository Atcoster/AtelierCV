import * as React from 'react';
import { useNavigate } from 'react-router';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVDocument, JobAnalysis } from '@/types';
import type { EditorSnapshotState } from '../types/editor-types';
import { useEditorHistory } from '../types/use-editor-history';
import type { CVMetaState } from './types';
import { useEditorAutosave } from './use-editor-autosave';

function toEditorSnapshot(doc: CVDocument): EditorSnapshotState {
  return {
    title: doc.title,
    targetRole: doc.targetRole,
    targetCompany: doc.targetCompany,
    templateId: doc.templateId,
    profileSnapshot: doc.profileSnapshot,
    designConfig: doc.designConfig,
  };
}

export function useEditorDocument(cvId: string) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [cvMeta, setCvMeta] = React.useState<CVMetaState>({
    atsReport: null,
    jobAnalysisId: null,
  });
  const [jobAnalysis, setJobAnalysis] = React.useState<JobAnalysis | null>(null);
  const [duplicating, setDuplicating] = React.useState(false);

  const { present, canUndo, canRedo, reset, commit, replacePresent, undo, redo } =
    useEditorHistory(null);

  const autosave = useEditorAutosave(cvId, present);
  const {
    saveStatus,
    setSaveStatus,
    dirtyRef,
    latestStateRef,
    editSeqRef,
    cancelPendingSave,
    ensureSaved,
  } = autosave;

  const loadDocument = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/cvs/${cvId}`);
      if (res.status === 404) {
        setLoadError(t('editor.docNotFound'));
        setLoading(false);
        return;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || t('editor.loadDocFailed'));
      }
      const data = (await res.json()) as { cv?: CVDocument };
      if (!data.cv) {
        throw new Error(t('editor.malformedResponse'));
      }
      const doc = data.cv;
      cancelPendingSave();
      editSeqRef.current = 0;
      reset(toEditorSnapshot(doc));
      setCvMeta({
        atsReport: doc.atsReport,
        jobAnalysisId: doc.jobAnalysisId,
      });
      dirtyRef.current = false;
      setSaveStatus('saved');

      if (doc.jobAnalysisId) {
        void fetch('/api/analyses')
          .then((r) => (r.ok ? r.json() : null))
          .then((listData: { analyses?: JobAnalysis[] } | null) => {
            const matched = listData?.analyses?.find((a) => a.id === doc.jobAnalysisId);
            if (matched) setJobAnalysis(matched);
          })
          .catch(() => {
            // non-fatal
          });
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : t('editor.loadEditorFailed'),
      );
    } finally {
      setLoading(false);
    }
  }, [cvId, reset, cancelPendingSave, editSeqRef, dirtyRef, setSaveStatus, t]);

  React.useEffect(() => {
    void loadDocument();
  }, [loadDocument]);

  const updateSnapshot = React.useCallback(
    (updater: (cur: EditorSnapshotState) => EditorSnapshotState) => {
      if (!latestStateRef.current) return;
      editSeqRef.current += 1;
      dirtyRef.current = true;
      commit(updater(latestStateRef.current));
    },
    [commit, dirtyRef, editSeqRef, latestStateRef],
  );

  const handleUndo = React.useCallback(() => {
    editSeqRef.current += 1;
    dirtyRef.current = true;
    undo();
  }, [dirtyRef, editSeqRef, undo]);

  const handleRedo = React.useCallback(() => {
    editSeqRef.current += 1;
    dirtyRef.current = true;
    redo();
  }, [dirtyRef, editSeqRef, redo]);

  const applyRemoteCvSnapshot = React.useCallback(
    (remoteCv: CVDocument) => {
      cancelPendingSave();
      editSeqRef.current += 1;
      dirtyRef.current = false;
      reset(toEditorSnapshot(remoteCv));
      setCvMeta((prev) => ({
        ...prev,
        atsReport: remoteCv.atsReport ?? null,
        jobAnalysisId: remoteCv.jobAnalysisId ?? prev.jobAnalysisId,
      }));
      setSaveStatus('saved');
    },
    [cancelPendingSave, dirtyRef, editSeqRef, reset, setSaveStatus],
  );

  const handleDuplicate = React.useCallback(async () => {
    setDuplicating(true);
    try {
      await ensureSaved();
      const res = await fetch(`/api/cvs/${cvId}/duplicate`, { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        cv?: CVDocument;
      };
      if (!res.ok || !data.cv) {
        throw new Error(data.error || t('editor.duplicateFailed'));
      }
      pushToast({
        tone: 'success',
        title: t('editor.duplicateSuccessTitle'),
        description: t('editor.duplicateSuccessDesc', { title: data.cv.title }),
      });
      navigate(`/editor/${data.cv.id}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('editor.duplicateFailedTitle'),
        description: err instanceof Error ? err.message : t('editor.duplicateFailed'),
      });
    } finally {
      setDuplicating(false);
    }
  }, [cvId, ensureSaved, navigate, pushToast, t]);

  return {
    loading,
    loadError,
    present,
    cvMeta,
    setCvMeta,
    jobAnalysis,
    setJobAnalysis,
    saveStatus,
    canUndo,
    canRedo,
    duplicating,
    latestStateRef,
    editSeqRef,
    dirtyRef,
    loadDocument,
    updateSnapshot,
    replacePresent,
    ensureSaved,
    handleUndo,
    handleRedo,
    applyRemoteCvSnapshot,
    handleDuplicate,
  };
}
