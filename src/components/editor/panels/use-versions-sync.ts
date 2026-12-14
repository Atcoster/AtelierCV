import * as React from 'react';
import { useToast } from '@/components/ui';
import { LOCALE_META, useI18n } from '@/lib/i18n';
import type { CVDocument, CVVersion } from '@/types';
import {
  createCvSnapshot,
  fetchCvVersions,
  restoreCvSnapshot,
  syncCvWithProfile,
} from './versions-api';

export interface UseVersionsSyncParams {
  cvId: string;
  onEnsureSaved?: () => Promise<boolean>;
  onRestored: (cv: CVDocument) => void;
  onSynced: (cv: CVDocument) => void;
  snapshotTriggerCount: number;
}

/**
 * State and API orchestration hook for CV version snapshots, restores, and profile sync.
 */
export function useVersionsSync({
  cvId,
  onEnsureSaved,
  onRestored,
  onSynced,
  snapshotTriggerCount,
}: UseVersionsSyncParams) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();
  const [versions, setVersions] = React.useState<CVVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = React.useState(true);
  const [versionsError, setVersionsError] = React.useState<string | null>(null);
  const [snapshotLabel, setSnapshotLabel] = React.useState('');
  const [savingSnapshot, setSavingSnapshot] = React.useState(false);
  const [restoreTarget, setRestoreTarget] = React.useState<CVVersion | null>(null);
  const [restoring, setRestoring] = React.useState(false);
  const [selectedSyncSections, setSelectedSyncSections] = React.useState<string[]>([
    'personalDetails',
    'workExperience',
    'skills',
  ]);
  const [syncingDirection, setSyncingDirection] = React.useState<
    'profile-to-cv' | 'cv-to-profile' | null
  >(null);
  const snapshotInputRef = React.useRef<HTMLInputElement>(null);

  const loadVersions = React.useCallback(async () => {
    setLoadingVersions(true);
    setVersionsError(null);
    try {
      setVersions(await fetchCvVersions(cvId, t('errors.loadFailed')));
    } catch (err) {
      setVersionsError(err instanceof Error ? err.message : t('errors.loadFailed'));
    } finally {
      setLoadingVersions(false);
    }
  }, [cvId, t]);

  React.useEffect(() => {
    void loadVersions();
  }, [loadVersions]);

  React.useEffect(() => {
    if (snapshotTriggerCount > 0) {
      snapshotInputRef.current?.focus();
    }
  }, [snapshotTriggerCount]);

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSnapshot(true);
    try {
      if (onEnsureSaved && !(await onEnsureSaved())) {
        throw new Error(t('errors.saveFailed'));
      }
      const label =
        snapshotLabel.trim() ||
        t('editor.verDefaultSnapshotLabel', {
          time: new Date().toLocaleTimeString(LOCALE_META[locale].bcp47),
        });
      const version = await createCvSnapshot(cvId, label, t('errors.saveFailed'));
      setVersions((prev) => [version, ...prev]);
      setSnapshotLabel('');
      pushToast({
        tone: 'success',
        title: t('editor.verSnapshotSavedToast'),
        description: `"${version.label}" (v${version.versionNumber})`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('errors.saveFailed'),
        description: err instanceof Error ? err.message : t('errors.saveFailed'),
      });
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setRestoring(true);
    try {
      if (onEnsureSaved) await onEnsureSaved();
      const restored = await restoreCvSnapshot(cvId, restoreTarget.id, t('errors.generic'));
      onRestored(restored);
      pushToast({
        tone: 'success',
        title: t('editor.verRestoredToast'),
        description: `v${restoreTarget.versionNumber} (${restoreTarget.label})`,
      });
      setRestoreTarget(null);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('errors.generic'),
        description: err instanceof Error ? err.message : t('errors.generic'),
      });
    } finally {
      setRestoring(false);
    }
  };

  const toggleSyncSection = (id: string) => {
    setSelectedSyncSections((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSync = async (direction: 'profile-to-cv' | 'cv-to-profile') => {
    if (selectedSyncSections.length === 0) {
      pushToast({
        tone: 'warning',
        title: t('editor.syncSelectOneTitle'),
        description: t('editor.syncSelectOneDesc'),
      });
      return;
    }
    setSyncingDirection(direction);
    try {
      if (onEnsureSaved && !(await onEnsureSaved())) {
        throw new Error(t('errors.saveFailed'));
      }
      const synced = await syncCvWithProfile(
        cvId,
        direction,
        selectedSyncSections,
        t('errors.generic'),
      );
      onSynced(synced);
      pushToast({
        tone: 'success',
        title:
          direction === 'profile-to-cv'
            ? t('editor.syncPulledToast')
            : t('editor.syncPushedToast'),
        description: t('common.itemsCount', { count: selectedSyncSections.length }),
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('errors.generic'),
        description: err instanceof Error ? err.message : t('errors.generic'),
      });
    } finally {
      setSyncingDirection(null);
    }
  };

  return {
    versions,
    loadingVersions,
    versionsError,
    snapshotLabel,
    setSnapshotLabel,
    savingSnapshot,
    restoreTarget,
    setRestoreTarget,
    restoring,
    selectedSyncSections,
    syncingDirection,
    snapshotInputRef,
    loadVersions,
    handleSaveSnapshot,
    handleConfirmRestore,
    toggleSyncSection,
    handleSync,
  };
}
