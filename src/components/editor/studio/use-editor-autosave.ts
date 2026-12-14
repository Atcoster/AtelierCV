import * as React from 'react';
import { useI18n } from '@/lib/i18n';
import type { EditorSnapshotState, SaveStatus } from '../types/editor-types';

export function useEditorAutosave(
  cvId: string,
  present: EditorSnapshotState | null,
) {
  const { t } = useI18n();
  const [saveStatus, setSaveStatus] = React.useState<SaveStatus>('saved');

  const dirtyRef = React.useRef(false);
  const latestStateRef = React.useRef<EditorSnapshotState | null>(null);
  const editSeqRef = React.useRef(0);
  const saveSeqRef = React.useRef(0);
  const debounceTimerRef = React.useRef<number | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const inFlightSaveRef = React.useRef<{
    editSeq: number;
    promise: Promise<boolean>;
  } | null>(null);

  React.useEffect(() => {
    latestStateRef.current = present;
  }, [present]);

  const cancelPendingSave = React.useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    saveSeqRef.current += 1;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    inFlightSaveRef.current = null;
  }, []);

  React.useEffect(
    () => () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (dirtyRef.current && latestStateRef.current) {
        const snapshot = latestStateRef.current;
        dirtyRef.current = false;
        void fetch(`/api/cvs/${cvId}?minimal=1`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            title: snapshot.title,
            targetRole: snapshot.targetRole,
            targetCompany: snapshot.targetCompany,
            templateId: snapshot.templateId,
            profileSnapshot: snapshot.profileSnapshot,
            designConfig: snapshot.designConfig,
          }),
        }).catch(() => {});
        return;
      }
      cancelPendingSave();
    },
    [cvId, cancelPendingSave],
  );

  const persistPatch = React.useCallback(
    async (
      snapshot: EditorSnapshotState,
      snapshotEditSeq: number,
    ): Promise<boolean> => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const seq = ++saveSeqRef.current;
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setSaveStatus('saving');

      let saveEntry: { editSeq: number; promise: Promise<boolean> } | null = null;
      const savePromise = (async (): Promise<boolean> => {
        try {
          const res = await fetch(`/api/cvs/${cvId}?minimal=1`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              title: snapshot.title,
              targetRole: snapshot.targetRole,
              targetCompany: snapshot.targetCompany,
              templateId: snapshot.templateId,
              profileSnapshot: snapshot.profileSnapshot,
              designConfig: snapshot.designConfig,
            }),
          });
          if (!res.ok) {
            throw new Error(t('errors.saveFailed'));
          }
          if (seq !== saveSeqRef.current) {
            return false;
          }
          if (editSeqRef.current === snapshotEditSeq) {
            dirtyRef.current = false;
            setSaveStatus('saved');
          } else {
            setSaveStatus('unsaved');
          }
          return true;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return false;
          }
          if (seq === saveSeqRef.current) {
            setSaveStatus('error');
          }
          return false;
        } finally {
          if (abortControllerRef.current === controller) {
            abortControllerRef.current = null;
          }
          if (saveEntry && inFlightSaveRef.current === saveEntry) {
            inFlightSaveRef.current = null;
          }
        }
      })();

      saveEntry = { editSeq: snapshotEditSeq, promise: savePromise };
      inFlightSaveRef.current = saveEntry;
      return savePromise;
    },
    [cvId, t],
  );

  React.useEffect(() => {
    if (!present || !dirtyRef.current) return;
    setSaveStatus('unsaved');
    const capturedEditSeq = editSeqRef.current;
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      if (latestStateRef.current && dirtyRef.current) {
        void persistPatch(
          latestStateRef.current,
          editSeqRef.current || capturedEditSeq,
        );
      }
    }, 850);
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [present, persistPatch]);

  const ensureSaved = React.useCallback(async (): Promise<boolean> => {
    if (!latestStateRef.current) return false;
    const currentInFlight = inFlightSaveRef.current;
    if (currentInFlight && currentInFlight.editSeq === editSeqRef.current) {
      const ok = await currentInFlight.promise;
      if (ok && !dirtyRef.current) return true;
      if (!latestStateRef.current) return false;
      return persistPatch(latestStateRef.current, editSeqRef.current);
    }
    if (!dirtyRef.current) return true;
    return persistPatch(latestStateRef.current, editSeqRef.current);
  }, [persistPatch]);

  React.useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (
        dirtyRef.current ||
        saveStatus === 'saving' ||
        saveStatus === 'unsaved' ||
        saveStatus === 'error'
      ) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStatus]);

  return {
    saveStatus,
    setSaveStatus,
    dirtyRef,
    latestStateRef,
    editSeqRef,
    cancelPendingSave,
    ensureSaved,
  };
}
