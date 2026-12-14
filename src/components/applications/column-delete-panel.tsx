import { AlertTriangle } from 'lucide-react';
import { Button, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { DraftColumn } from './column-helpers';

export interface ColumnDeletePanelProps {
  pendingDelete: DraftColumn;
  pendingDeleteCount: number;
  remainingTargetOptions: Array<{ value: string; label: string }>;
  moveTargetId: string;
  deleting: boolean;
  onChangeMoveTarget: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ColumnDeletePanel({
  pendingDelete,
  pendingDeleteCount,
  remainingTargetOptions,
  moveTargetId,
  deleting,
  onChangeMoveTarget,
  onCancel,
  onConfirm,
}: ColumnDeletePanelProps) {
  const { t } = useI18n();
  const displayTitle = pendingDelete.displayInput.trim() || pendingDelete.label;

  return (
    <div
      role="alertdialog"
      aria-label={t('applications.deleteColumnTitle', { title: displayTitle })}
      className="rounded-xl border border-[var(--semantic-danger)]/40 bg-[var(--semantic-danger-bg)] p-4 space-y-3.5"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="h-5 w-5 shrink-0 text-[var(--semantic-danger)] mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1">
          <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            {t('applications.deleteColumnTitle', { title: displayTitle })}
          </h3>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            {pendingDeleteCount > 0
              ? t('applications.deleteColumnReassignDesc', {
                  count: pendingDeleteCount,
                })
              : t('applications.deleteColumnEmptyDesc')}
          </p>
        </div>
      </div>

      {pendingDeleteCount > 0 && remainingTargetOptions.length > 0 && (
        <Select
          label={t('applications.moveCardsToLabel')}
          value={moveTargetId}
          onChange={(e) => onChangeMoveTarget(e.target.value)}
          options={remainingTargetOptions}
        />
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" disabled={deleting} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button variant="danger" size="sm" loading={deleting} onClick={onConfirm}>
          {t('applications.confirmRemoveColumnBtn')}
        </Button>
      </div>
    </div>
  );
}
