import * as React from 'react';
import type {
  ApplicationColumnTone,
  ApplicationPipelineColumn,
  JobApplication,
} from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  computeColumnCounts,
  deleteColumnRequest,
  formatColumnRemovedDescription,
  mapColumnsToDrafts,
  saveColumnsRequest,
  toColumnPersistPayload,
} from './column-api';
import {
  getColumnDisplayLabel,
  MAX_PIPELINE_COLUMNS,
  slugifyColumnId,
  type DraftColumn,
} from './column-helpers';

interface UseColumnManagerOptions {
  open: boolean;
  columns: ApplicationPipelineColumn[];
  applications: JobApplication[];
  initialFocusAdd: boolean;
  onClose: () => void;
  onColumnsUpdated: (
    nextColumns: ApplicationPipelineColumn[],
    reassignment?: { fromColumnId: string; toColumnId: string; movedCount: number },
  ) => void;
}

export function useColumnManager({
  open,
  columns,
  applications,
  initialFocusAdd,
  onClose,
  onColumnsUpdated,
}: UseColumnManagerOptions) {
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [drafts, setDrafts] = React.useState<DraftColumn[]>([]);
  const [newName, setNewName] = React.useState('');
  const [newTone, setNewTone] = React.useState<ApplicationColumnTone>('info');
  const [addError, setAddError] = React.useState<string | undefined>(undefined);
  const [saving, setSaving] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<DraftColumn | null>(null);
  const [moveTargetId, setMoveTargetId] = React.useState('');
  const [deleting, setDeleting] = React.useState(false);
  const addInputRef = React.useRef<HTMLInputElement>(null);
  const wasOpenRef = React.useRef(false);

  React.useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;
    setDrafts(mapColumnsToDrafts([...columns].sort((a, b) => a.order - b.order), t));
    setNewName('');
    setNewTone('info');
    setAddError(undefined);
    setPendingDelete(null);
    setMoveTargetId('');
  }, [open, columns, t]);

  React.useEffect(() => {
    if (!open || !initialFocusAdd) return undefined;
    const timer = window.setTimeout(() => addInputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open, initialFocusAdd]);

  const countsByColumn = React.useMemo(
    () => computeColumnCounts(columns, applications),
    [applications, columns],
  );

  const persistColumns = async (
    nextList: ApplicationPipelineColumn[],
    toastMeta?: { title: string; description: string },
  ): Promise<boolean> => {
    setSaving(true);
    try {
      const saved = await saveColumnsRequest(nextList, t);
      onColumnsUpdated(saved);
      if (toastMeta) pushToast({ ...toastMeta, tone: 'success' });
      return true;
    } catch (err) {
      pushToast({ title: t('applications.saveFailedTitle'), description: err instanceof Error ? err.message : t('applications.columnSaveErrorFallback'), tone: 'error' });
      return false;
    } finally { setSaving(false); }
  };

  const handleMoveDraft = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= drafts.length) return;
    setDrafts((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      if (!item) return prev;
      next.splice(targetIdx, 0, item);
      return next.map((c, idx) => ({ ...c, order: idx }));
    });
  };

  const handleUpdateDraftLabel = (id: string, value: string) =>
    setDrafts((prev) => prev.map((c) => (c.id === id ? { ...c, displayInput: value } : c)));

  const handleUpdateDraftTone = (id: string, tone: ApplicationColumnTone) =>
    setDrafts((prev) => prev.map((c) => (c.id === id ? { ...c, tone } : c)));

  const handleAddColumn = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return setAddError(t('applications.columnNameRequiredErr'));
    if (drafts.length >= MAX_PIPELINE_COLUMNS) return setAddError(t('applications.columnLimitReached'));
    const created: DraftColumn = {
      id: slugifyColumnId(trimmed, new Set(drafts.map((c) => c.id))),
      label: trimmed,
      tone: newTone,
      isDefault: false,
      order: drafts.length,
      displayInput: trimmed,
      originalDefaultLabel: trimmed,
    };
    const nextDrafts = [...drafts, created];
    setAddError(undefined);
    const ok = await persistColumns(toColumnPersistPayload(nextDrafts), {
      title: t('applications.columnAddedToastTitle'),
      description: t('applications.columnAddedToastDesc', { title: trimmed }),
    });
    if (ok) {
      setDrafts(nextDrafts);
      setNewName('');
    }
  };

  const handleSaveAll = async () => {
    const ok = await persistColumns(toColumnPersistPayload(drafts), {
      title: t('applications.columnsSavedToastTitle'),
      description: t('applications.columnsSavedToastDesc'),
    });
    if (ok) onClose();
  };

  const startDeleteColumn = (col: DraftColumn) => {
    if (drafts.length <= 1) return;
    setPendingDelete(col);
    setMoveTargetId(drafts.find((c) => c.id !== col.id)?.id ?? '');
  };

  const handleConfirmDeleteColumn = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      const data = await deleteColumnRequest(pendingDelete.id, moveTargetId || undefined, t);
      const nextCols = data.columns ?? drafts.filter((c) => c.id !== pendingDelete.id);
      const movedCount = data.movedCount ?? 0;
      const targetId = data.movedToColumnId ?? moveTargetId;
      const targetCol = nextCols.find((c) => c.id === targetId);
      const targetLabel = targetCol ? getColumnDisplayLabel(targetCol, t) : targetId;
      onColumnsUpdated(nextCols, { fromColumnId: pendingDelete.id, toColumnId: targetId, movedCount });
      setDrafts(mapColumnsToDrafts(nextCols, t));
      const deletedLabel = pendingDelete.displayInput.trim() || pendingDelete.label;
      pushToast({
        title: t('applications.columnRemovedToastTitle'),
        description: formatColumnRemovedDescription(deletedLabel, movedCount, targetLabel, t),
        tone: 'success',
      });
      setPendingDelete(null);
    } catch (err) {
      pushToast({ title: t('applications.deleteFailedTitle'), description: err instanceof Error ? err.message : t('applications.columnDeleteErrorFallback'), tone: 'error' });
    } finally { setDeleting(false); }
  };

  return {
    drafts, newName, setNewName, newTone, setNewTone, addError, setAddError,
    saving, pendingDelete, setPendingDelete, moveTargetId, setMoveTargetId,
    deleting, addInputRef, countsByColumn, handleMoveDraft, handleUpdateDraftLabel,
    handleUpdateDraftTone, handleAddColumn, handleSaveAll, startDeleteColumn,
    handleConfirmDeleteColumn,
  };
}
