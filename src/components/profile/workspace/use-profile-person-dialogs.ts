import * as React from 'react';
import type { ProfileSummary } from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  clearOrDeletePersonProfile,
  createPersonProfile,
  renamePersonProfile,
} from './profile-api-actions';

export interface UseProfilePersonDialogsArgs {
  profileId: string | null;
  profileLabel: string;
  fullName: string;
  isLastProfile: boolean;
  managerBusy: boolean;
  setManagerBusy: (busy: boolean) => void;
  setProfileLabel: (label: string) => void;
  setProfiles: (profiles: ProfileSummary[]) => void;
  loadProfile: () => Promise<void>;
  emitProfileChanged: (id?: string, skipSelf?: boolean) => void;
}

export function useProfilePersonDialogs({
  profileId,
  profileLabel,
  fullName,
  isLastProfile,
  managerBusy,
  setManagerBusy,
  setProfileLabel,
  setProfiles,
  loadProfile,
  emitProfileChanged,
}: UseProfilePersonDialogsArgs) {
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [newPersonOpen, setNewPersonOpen] = React.useState(false);
  const [newPersonName, setNewPersonName] = React.useState('');
  const [newPersonError, setNewPersonError] = React.useState<string | null>(null);

  const [renameOpen, setRenameOpen] = React.useState(false);
  const [renameValue, setRenameValue] = React.useState('');
  const [renameError, setRenameError] = React.useState<string | null>(null);

  const [deleteProfileOpen, setDeleteProfileOpen] = React.useState(false);

  const openNewPersonDialog = () => {
    setNewPersonName('');
    setNewPersonError(null);
    setNewPersonOpen(true);
  };

  const openRenameDialog = () => {
    setRenameValue(profileLabel || fullName || '');
    setRenameError(null);
    setRenameOpen(true);
  };

  const handleCreatePerson = async () => {
    if (managerBusy) return;
    setManagerBusy(true);
    setNewPersonError(null);
    const trimmed = newPersonName.trim();
    try {
      const data = await createPersonProfile(trimmed, t('errors.saveFailed'));
      await loadProfile();
      emitProfileChanged(data.profileId, true);
      const createdName = trimmed || data.label?.trim() || t('common.unnamedPerson');
      pushToast({
        title: t('common.personCreatedToast', { name: createdName }),
        tone: 'success',
      });
      setNewPersonOpen(false);
      setNewPersonName('');
    } catch (err) {
      setNewPersonError(err instanceof Error ? err.message : t('errors.saveFailed'));
    } finally {
      setManagerBusy(false);
    }
  };

  const handleRenamePerson = async () => {
    if (managerBusy || !profileId) return;
    setManagerBusy(true);
    setRenameError(null);
    try {
      const data = await renamePersonProfile(profileId, renameValue.trim(), t('errors.saveFailed'));
      setProfileLabel(data.record?.label ?? renameValue.trim());
      if (Array.isArray(data.profiles)) setProfiles(data.profiles);
      emitProfileChanged(profileId, true);
      pushToast({ title: t('common.personRenamedToast'), tone: 'success' });
      setRenameOpen(false);
    } catch (err) {
      setRenameError(err instanceof Error ? err.message : t('errors.saveFailed'));
    } finally {
      setManagerBusy(false);
    }
  };

  const handleDeletePerson = async () => {
    if (managerBusy || !profileId) return;
    setManagerBusy(true);
    try {
      const data = await clearOrDeletePersonProfile(
        profileId,
        isLastProfile,
        t('errors.saveFailed'),
      );
      await loadProfile();
      emitProfileChanged(isLastProfile ? profileId : data.activeProfileId, true);
      pushToast({
        title: isLastProfile ? t('common.personClearedToast') : t('common.personDeletedToast'),
        tone: 'success',
      });
      setDeleteProfileOpen(false);
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : t('errors.saveFailed'),
        tone: 'error',
      });
    } finally {
      setManagerBusy(false);
    }
  };

  return {
    newPersonOpen,
    setNewPersonOpen,
    newPersonName,
    setNewPersonName,
    newPersonError,
    renameOpen,
    setRenameOpen,
    renameValue,
    setRenameValue,
    renameError,
    deleteProfileOpen,
    setDeleteProfileOpen,
    openNewPersonDialog,
    openRenameDialog,
    handleCreatePerson,
    handleRenamePerson,
    handleDeletePerson,
  };
}
