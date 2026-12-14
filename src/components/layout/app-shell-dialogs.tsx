import type { UserSettings } from '@/types';
import { AiBrainModal } from './ai-brain-modal';
import type { ProfileManagerState } from './app-shell-types';
import { ProfileSwitcherDialogs } from './profile-switcher-dialogs';

interface AppShellDialogsProps {
  aiBrainOpen: boolean;
  onCloseAiBrain: () => void;
  onSettingsUpdated: (next: UserSettings) => void;
  profileManager: ProfileManagerState;
}

export function AppShellDialogs({
  aiBrainOpen,
  onCloseAiBrain,
  onSettingsUpdated,
  profileManager,
}: AppShellDialogsProps) {
  return (
    <>
      <AiBrainModal
        open={aiBrainOpen}
        onClose={onCloseAiBrain}
        onSettingsUpdated={onSettingsUpdated}
      />
      <ProfileSwitcherDialogs
        newOpen={profileManager.newOpen}
        newName={profileManager.newName}
        creating={profileManager.creating}
        createError={profileManager.createError}
        onNewNameChange={profileManager.setNewName}
        onCloseNew={() => profileManager.setNewOpen(false)}
        onCreate={profileManager.handleCreate}
        deleteTarget={profileManager.deleteTarget}
        isLastProfile={profileManager.isLastProfile}
        deleting={profileManager.deleting}
        getProfileDisplayName={profileManager.getProfileDisplayName}
        onCloseDelete={() => profileManager.setDeleteTarget(null)}
        onConfirmDelete={profileManager.handleConfirmDelete}
      />
    </>
  );
}
