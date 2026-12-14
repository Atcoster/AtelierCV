import * as React from 'react';
import { ErrorBanner, Skeleton } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { tryBuildEmptyProfileDecision } from '@/lib/profile-import-guard';
import { computeProfileCompletion } from '@/components/dashboard/formatters';
import { ImportProfileModal } from './import-profile-modal';
import type { ImportPreviewState } from './import/import-modal-helpers';
import { SmartProfileCoach } from './smart-profile-coach';
import type { SmartCoachTab } from './smart-coach-utils';
import { UnassignedInbox } from './unassigned-inbox';
import { highlightAndFocusCoachTarget } from './coach-target-jump';
import { LinkedinClipProgressDialog } from './workspace/linkedin-clip-progress-dialog';
import { ProfileHeaderBar } from './workspace/profile-header-bar';
import { ProfilePersonDialogs } from './workspace/profile-person-dialogs';
import { ProfileTabPanel, type ProfileTab } from './workspace/profile-tab-panel';
import { useLinkedinClipReceiver } from './workspace/use-linkedin-clip-receiver';
import { useProfilePersonDialogs } from './workspace/use-profile-person-dialogs';
import { useProfileWorkspace } from './workspace/use-profile-workspace';

export function ProfileClient() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = React.useState<ProfileTab>('personal');
  const [importOpen, setImportOpen] = React.useState(false);
  const [importMode, setImportMode] = React.useState<'cv' | 'linkedin'>('cv');
  const [clippedPreview, setClippedPreview] = React.useState<ImportPreviewState | null>(null);
  const [photoModalOpen, setPhotoModalOpen] = React.useState(false);

  const closeImportModal = React.useCallback(() => {
    setImportOpen(false);
    setClippedPreview(null);
  }, []);
  const ws = useProfileWorkspace(closeImportModal);

  const handleReceivedClipPreview = React.useCallback(
    (preview: ImportPreviewState) => {
      const autoDecision = ws.profile
        ? tryBuildEmptyProfileDecision(
            ws.profile,
            preview.profile,
            t('common.unnamedPerson'),
            {
              activeProfileId: ws.profileId ?? undefined,
              savedProfiles: ws.profiles,
              isLikelyScanned: preview.isLikelyScanned,
              diagnostics: preview.diagnostics,
            },
          )
        : null;
      if (autoDecision) {
        setImportOpen(false);
        setClippedPreview(null);
        void ws.handleApplyImportedProfile(autoDecision);
        return;
      }
      setClippedPreview(preview);
      setImportMode('linkedin');
      setImportOpen(true);
    },
    [t, ws],
  );
  const { clipImporting, cancelClipImport } = useLinkedinClipReceiver(handleReceivedClipPreview);

  const isLastProfile = ws.profiles.length <= 1;
  const activePersonName =
    ws.profileLabel.trim() ||
    ws.profile?.personalDetails.fullName.trim() ||
    t('common.unnamedPerson');

  const dialogs = useProfilePersonDialogs({
    profileId: ws.profileId,
    profileLabel: ws.profileLabel,
    fullName: ws.profile?.personalDetails.fullName ?? '',
    isLastProfile,
    managerBusy: ws.managerBusy,
    setManagerBusy: ws.setManagerBusy,
    setProfileLabel: ws.setProfileLabel,
    setProfiles: ws.setProfiles,
    loadProfile: ws.loadProfile,
    emitProfileChanged: ws.emitProfileChanged,
  });

  const handleJumpToTarget = React.useCallback((tab: SmartCoachTab, targetId: string) => {
    setActiveTab(tab);
    window.setTimeout(() => {
      highlightAndFocusCoachTarget(targetId);
    }, 90);
  }, []);

  if (ws.loading || !ws.profile) {
    if (ws.loadError) {
      return (
        <div className="w-full">
          <ErrorBanner
            title={t('profile.loadErrorTitle')}
            message={ws.loadError}
            onRetry={ws.loadProfile}
          />
        </div>
      );
    }
    return (
      <div className="w-full space-y-4">
        <LinkedinClipProgressDialog open={clipImporting} onCancel={cancelClipImport} />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-20 w-full" rounded="lg" />
        <Skeleton className="h-96 w-full" rounded="lg" />
      </div>
    );
  }

  const liveCompleteness = computeProfileCompletion(ws.profile);
  const displayedScore = ws.dirty ? liveCompleteness : ws.serverScore || liveCompleteness;

  return (
    <div className="w-full space-y-4">
      <LinkedinClipProgressDialog open={clipImporting} onCancel={cancelClipImport} />
      <ProfileHeaderBar
        saveStatus={ws.saveStatus}
        updatedAt={ws.updatedAt}
        managerBusy={ws.managerBusy}
        profileId={ws.profileId}
        isLastProfile={isLastProfile}
        onOpenImport={() => {
          setClippedPreview(null);
          setImportMode('cv');
          setImportOpen(true);
        }}
        onSaveNow={() => void ws.persistProfile(ws.profile!, true)}
        onExportJson={ws.handleExportJson}
        onOpenNewPerson={dialogs.openNewPersonDialog}
        onOpenRenamePerson={dialogs.openRenameDialog}
        onOpenDeletePerson={() => dialogs.setDeleteProfileOpen(true)}
      />

      <SmartProfileCoach
        profile={ws.profile}
        displayedScore={displayedScore}
        onChangeProfile={ws.updateProfile}
        onJumpToTarget={handleJumpToTarget}
      />

      <UnassignedInbox profile={ws.profile} onChangeProfile={ws.updateProfile} />

      <ProfileTabPanel
        activeTab={activeTab}
        profile={ws.profile}
        onChangeTab={setActiveTab}
        onChangeProfile={ws.updateProfile}
        onOpenPhotoStudio={() => setPhotoModalOpen(true)}
      />

      <ImportProfileModal
        open={importOpen}
        initialMode={importMode}
        incomingPreview={clippedPreview}
        currentProfile={ws.profile}
        savedProfiles={ws.profiles}
        activeProfileId={ws.profileId}
        onClose={closeImportModal}
        onApplyImportedProfile={ws.handleApplyImportedProfile}
      />

      <ProfilePersonDialogs
        managerBusy={ws.managerBusy}
        isLastProfile={isLastProfile}
        activePersonName={activePersonName}
        newPersonOpen={dialogs.newPersonOpen}
        newPersonName={dialogs.newPersonName}
        newPersonError={dialogs.newPersonError}
        onCloseNewPerson={() => dialogs.setNewPersonOpen(false)}
        onChangeNewPersonName={dialogs.setNewPersonName}
        onConfirmNewPerson={() => void dialogs.handleCreatePerson()}
        renameOpen={dialogs.renameOpen}
        renameValue={dialogs.renameValue}
        renameError={dialogs.renameError}
        onCloseRename={() => dialogs.setRenameOpen(false)}
        onChangeRenameValue={dialogs.setRenameValue}
        onConfirmRename={() => void dialogs.handleRenamePerson()}
        deleteProfileOpen={dialogs.deleteProfileOpen}
        onCloseDelete={() => dialogs.setDeleteProfileOpen(false)}
        onConfirmDelete={dialogs.handleDeletePerson}
        photoModalOpen={photoModalOpen}
        photoConfig={ws.profile.personalDetails.photoConfig}
        onClosePhotoModal={() => setPhotoModalOpen(false)}
        onSavePhotoConfig={(photoConfig) =>
          ws.updateProfile((prev) => ({
            ...prev,
            personalDetails: { ...prev.personalDetails, photoConfig },
          }))
        }
      />
    </div>
  );
}
