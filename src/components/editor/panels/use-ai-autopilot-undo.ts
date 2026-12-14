import * as React from 'react';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { createClientId } from '../types';
import type { AppliedEditUndoRecord } from './ai-assistant-types';

/**
 * Manage the latest auto-applied AI edit record and its 10-second floating undo toast.
 */
export function useAiAutopilotUndo() {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [lastAutoApplied, setLastAutoApplied] =
    React.useState<AppliedEditUndoRecord | null>(null);
  const [undoToastOpen, setUndoToastOpen] = React.useState(false);
  const undoTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const recordAutoApplied = React.useCallback(
    (entry: Omit<AppliedEditUndoRecord, 'id'>) => {
      setLastAutoApplied({ id: createClientId(), ...entry });
      setUndoToastOpen(true);
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
      undoTimerRef.current = window.setTimeout(() => {
        setUndoToastOpen(false);
        undoTimerRef.current = null;
      }, 10_000);
    },
    [],
  );

  const handleUndoAutoApplied = React.useCallback(() => {
    if (!lastAutoApplied) return;
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    lastAutoApplied.revert();
    setUndoToastOpen(false);
    setLastAutoApplied(null);
    pushToast({
      tone: 'info',
      title: t('editor.aiUndoTitle'),
      description: t('editor.aiUndoDesc'),
    });
  }, [lastAutoApplied, pushToast, t]);

  return {
    lastAutoApplied,
    undoToastOpen,
    setUndoToastOpen,
    recordAutoApplied,
    handleUndoAutoApplied,
  };
}
