import { ConfirmDialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVDocument } from '@/types';
import { ProfileSyncCard } from './panels/profile-sync-card';
import { useVersionsSync } from './panels/use-versions-sync';
import { VersionHistoryCard } from './panels/version-history-card';

export interface VersionsSyncPanelProps {
  cvId: string;
  onEnsureSaved?: () => Promise<boolean>;
  onRestored: (cv: CVDocument) => void;
  onSynced: (cv: CVDocument) => void;
  snapshotTriggerCount?: number;
}

/**
 * Sidebar panel for saving CV snapshots, restoring history, and syncing with the master profile.
 */
export function VersionsSyncPanel({
  cvId,
  onEnsureSaved,
  onRestored,
  onSynced,
  snapshotTriggerCount = 0,
}: VersionsSyncPanelProps) {
  const { t } = useI18n();
  const state = useVersionsSync({
    cvId,
    onEnsureSaved,
    onRestored,
    onSynced,
    snapshotTriggerCount,
  });

  return (
    <div className="space-y-4">
      <VersionHistoryCard
        versions={state.versions}
        loadingVersions={state.loadingVersions}
        versionsError={state.versionsError}
        snapshotLabel={state.snapshotLabel}
        savingSnapshot={state.savingSnapshot}
        snapshotInputRef={state.snapshotInputRef}
        onSnapshotLabelChange={state.setSnapshotLabel}
        onSaveSnapshot={(e) => void state.handleSaveSnapshot(e)}
        onRetryLoad={() => void state.loadVersions()}
        onSelectRestore={state.setRestoreTarget}
      />

      <ProfileSyncCard
        selectedSyncSections={state.selectedSyncSections}
        syncingDirection={state.syncingDirection}
        onToggleSection={state.toggleSyncSection}
        onSync={(dir) => void state.handleSync(dir)}
      />

      <ConfirmDialog
        open={Boolean(state.restoreTarget)}
        onClose={() => state.setRestoreTarget(null)}
        onConfirm={() => void state.handleConfirmRestore()}
        loading={state.restoring}
        destructive
        title={t('editor.verRestoreConfirmTitle')}
        description={
          state.restoreTarget
            ? `v${state.restoreTarget.versionNumber} ("${state.restoreTarget.label}")`
            : ''
        }
        confirmLabel={t('editor.verRestoreConfirmBtn')}
        cancelLabel={t('common.cancel')}
      />
    </div>
  );
}
