import type { ApplicationPipelineColumn, JobApplication } from '@/types';
import { Button, Dialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ColumnAddForm } from './column-add-form';
import { ColumnDeletePanel } from './column-delete-panel';
import { ColumnDraftRow } from './column-draft-row';
import { useColumnManager } from './use-column-manager';

export {
  BUILT_IN_STATUS_LABEL_KEYS,
  COLUMN_TONE_DOT_CLASSES,
  COLUMN_TONE_LABEL_KEYS,
  COLUMN_TONE_ORDER,
  getColumnDisplayLabel,
  getStatusDisplayLabel,
  getStatusTone,
  resolveColumnIdForApp,
  slugifyColumnId,
} from './column-helpers';

export interface ColumnManagerModalProps {
  open: boolean;
  onClose: () => void;
  columns: ApplicationPipelineColumn[];
  applications: JobApplication[];
  initialFocusAdd?: boolean;
  onColumnsUpdated: (
    nextColumns: ApplicationPipelineColumn[],
    reassignment?: { fromColumnId: string; toColumnId: string; movedCount: number },
  ) => void;
}

export function ColumnManagerModal({
  open,
  onClose,
  columns,
  applications,
  initialFocusAdd = false,
  onColumnsUpdated,
}: ColumnManagerModalProps) {
  const { t } = useI18n();
  const {
    drafts,
    newName,
    setNewName,
    newTone,
    setNewTone,
    addError,
    setAddError,
    saving,
    pendingDelete,
    setPendingDelete,
    moveTargetId,
    setMoveTargetId,
    deleting,
    addInputRef,
    countsByColumn,
    handleMoveDraft,
    handleUpdateDraftLabel,
    handleUpdateDraftTone,
    handleAddColumn,
    handleSaveAll,
    startDeleteColumn,
    handleConfirmDeleteColumn,
  } = useColumnManager({
    open,
    columns,
    applications,
    initialFocusAdd,
    onClose,
    onColumnsUpdated,
  });

  const pendingDeleteCount = pendingDelete
    ? (countsByColumn.get(pendingDelete.id) ?? 0)
    : 0;
  const remainingTargetOptions = pendingDelete
    ? drafts
        .filter((c) => c.id !== pendingDelete.id)
        .map((c) => ({
          value: c.id,
          label: c.displayInput.trim() || c.label,
        }))
    : [];

  return (
    <Dialog
      open={open}
      onClose={() => !saving && !deleting && onClose()}
      title={t('applications.columnManagerTitle')}
      description={t('applications.columnManagerDesc')}
      size="lg"
      closeDisabled={saving || deleting}
      footer={
        <>
          <Button
            variant="outline"
            disabled={saving || deleting}
            onClick={onClose}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            loading={saving}
            disabled={deleting || Boolean(pendingDelete)}
            onClick={handleSaveAll}
          >
            {saving ? t('common.saving') : t('applications.saveColumnsButton')}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {pendingDelete && (
          <ColumnDeletePanel
            pendingDelete={pendingDelete}
            pendingDeleteCount={pendingDeleteCount}
            remainingTargetOptions={remainingTargetOptions}
            moveTargetId={moveTargetId}
            deleting={deleting}
            onChangeMoveTarget={setMoveTargetId}
            onCancel={() => setPendingDelete(null)}
            onConfirm={handleConfirmDeleteColumn}
          />
        )}

        <ColumnAddForm
          addInputRef={addInputRef}
          newName={newName}
          newTone={newTone}
          addError={addError}
          draftCount={drafts.length}
          disabled={saving || deleting}
          onChangeName={(val) => {
            setNewName(val);
            if (addError) setAddError(undefined);
          }}
          onChangeTone={setNewTone}
          onSubmit={handleAddColumn}
        />

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
              {t('applications.existingColumnsHeading', { count: drafts.length })}
            </h3>
            {drafts.length <= 1 && (
              <span className="text-[12px] text-[var(--ink-muted)]">
                {t('applications.minColumnsNotice')}
              </span>
            )}
          </div>

          <div className="space-y-2">
            {drafts.map((col, idx) => (
              <ColumnDraftRow
                key={col.id}
                column={col}
                index={idx}
                totalCount={drafts.length}
                cardCount={countsByColumn.get(col.id) ?? 0}
                disabled={saving || deleting}
                onUpdateLabel={handleUpdateDraftLabel}
                onUpdateTone={handleUpdateDraftTone}
                onMove={handleMoveDraft}
                onRequestDelete={startDeleteColumn}
              />
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
