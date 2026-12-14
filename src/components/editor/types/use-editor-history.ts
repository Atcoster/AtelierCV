import * as React from 'react';
import type { EditorSnapshotState } from './editor-types';

interface EditorHistoryState {
  past: EditorSnapshotState[];
  present: EditorSnapshotState | null;
  future: EditorSnapshotState[];
}

const HISTORY_COALESCE_WINDOW_MS = 600;

export interface CommitOptions {
  forceNewStep?: boolean;
}

/**
 * Bounded atomic undo/redo stack for live editor document state,
 * coalescing rapid keystroke commits within a 600ms window.
 */
export function useEditorHistory(initial: EditorSnapshotState | null) {
  const [history, setHistory] = React.useState<EditorHistoryState>({
    past: [],
    present: initial,
    future: [],
  });
  const lastCommitAtRef = React.useRef(0);

  const reset = React.useCallback((next: EditorSnapshotState) => {
    lastCommitAtRef.current = 0;
    setHistory({
      past: [],
      present: next,
      future: [],
    });
  }, []);

  const commit = React.useCallback((next: EditorSnapshotState, opts?: CommitOptions) => {
    const now = Date.now();
    const shouldCoalesce =
      !opts?.forceNewStep &&
      lastCommitAtRef.current > 0 &&
      now - lastCommitAtRef.current <= HISTORY_COALESCE_WINDOW_MS;
    lastCommitAtRef.current = now;

    setHistory((prev) => {
      if (shouldCoalesce && prev.past.length > 0) {
        return {
          past: prev.past,
          present: next,
          future: [],
        };
      }
      return {
        past: prev.present ? [...prev.past.slice(-39), prev.present] : prev.past,
        present: next,
        future: [],
      };
    });
  }, []);

  const replacePresent = React.useCallback((next: EditorSnapshotState) => {
    setHistory((prev) => ({
      ...prev,
      present: next,
    }));
  }, []);

  const undo = React.useCallback(() => {
    lastCommitAtRef.current = 0;
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1]!;
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: prev.present ? [prev.present, ...prev.future.slice(0, 39)] : prev.future,
      };
    });
  }, []);

  const redo = React.useCallback(() => {
    lastCommitAtRef.current = 0;
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0]!;
      return {
        past: prev.present ? [...prev.past.slice(-39), prev.present] : prev.past,
        present: next,
        future: prev.future.slice(1),
      };
    });
  }, []);

  return {
    present: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    reset,
    commit,
    replacePresent,
    undo,
    redo,
  };
}
