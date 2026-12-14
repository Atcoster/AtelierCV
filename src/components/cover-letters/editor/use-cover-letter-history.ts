import * as React from 'react';
import type { CoverLetter } from '@/types';
import type { EditorSaveStatus } from './types';

const HISTORY_COALESCE_MS = 600;
const MAX_HISTORY_STEPS = 30;

export function useCoverLetterHistory(
  setDirty: React.Dispatch<React.SetStateAction<boolean>>,
  setSaveStatus: React.Dispatch<React.SetStateAction<EditorSaveStatus>>,
) {
  const [letter, setLetter] = React.useState<CoverLetter | null>(null);
  const [past, setPast] = React.useState<CoverLetter[]>([]);
  const [future, setFuture] = React.useState<CoverLetter[]>([]);
  const lastPushAtRef = React.useRef(0);

  const resetHistory = React.useCallback((initial: CoverLetter) => {
    lastPushAtRef.current = 0;
    setLetter(initial);
    setPast([]);
    setFuture([]);
  }, []);

  const updateLetter = React.useCallback(
    (updater: (prev: CoverLetter) => CoverLetter) => {
      setLetter((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (next === prev) return prev;
        const now = Date.now();
        const shouldCoalesce =
          lastPushAtRef.current > 0 && now - lastPushAtRef.current <= HISTORY_COALESCE_MS;
        lastPushAtRef.current = now;
        setFuture([]);
        setPast((cur) =>
          shouldCoalesce && cur.length > 0
            ? cur
            : [...cur.slice(-(MAX_HISTORY_STEPS - 1)), prev],
        );
        return next;
      });
      setDirty(true);
      setSaveStatus('dirty');
    },
    [setDirty, setSaveStatus],
  );

  const handleUndo = React.useCallback(() => {
    if (past.length === 0) return;
    lastPushAtRef.current = 0;
    const previous = past[past.length - 1]!;
    setPast((cur) => cur.slice(0, -1));
    setLetter((cur) => {
      if (cur) setFuture((f) => [cur, ...f.slice(0, MAX_HISTORY_STEPS - 1)]);
      return previous;
    });
    setDirty(true);
    setSaveStatus('dirty');
  }, [past, setDirty, setSaveStatus]);

  const handleRedo = React.useCallback(() => {
    if (future.length === 0) return;
    lastPushAtRef.current = 0;
    const next = future[0]!;
    setFuture((cur) => cur.slice(1));
    setLetter((cur) => {
      if (cur) setPast((p) => [...p.slice(-(MAX_HISTORY_STEPS - 1)), cur]);
      return next;
    });
    setDirty(true);
    setSaveStatus('dirty');
  }, [future, setDirty, setSaveStatus]);

  return {
    letter,
    setLetter,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    resetHistory,
    updateLetter,
    handleUndo,
    handleRedo,
  };
}
