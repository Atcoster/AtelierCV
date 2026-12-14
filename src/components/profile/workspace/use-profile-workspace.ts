import * as React from 'react';
import type { CareerProfile, ProfileSummary } from '@/types';
import { useToast } from '@/components/ui';
import {
  ACTIVE_PROFILE_CHANGED_EVENT,
  notifyActiveProfileChanged,
} from '@/components/layout/profile-switcher';
import { useI18n } from '@/lib/i18n';
import { downloadBlob } from '@/components/dashboard/formatters';
import type { ProfileSaveStatus } from './profile-api-actions';
import { useProfileImportApply } from './use-profile-import-apply';
import { useProfilePersistence } from './use-profile-persistence';

export function useProfileWorkspace(onExternalProfileChange?: () => void) {
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [profile, setProfile] = React.useState<CareerProfile | null>(null);
  const [profileId, setProfileId] = React.useState<string | null>(null);
  const [profileLabel, setProfileLabel] = React.useState('');
  const [profiles, setProfiles] = React.useState<ProfileSummary[]>([]);
  const [serverScore, setServerScore] = React.useState<number>(0);
  const [updatedAt, setUpdatedAt] = React.useState<string | null>(null);

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState<ProfileSaveStatus>('saved');
  const [managerBusy, setManagerBusy] = React.useState(false);

  const skipSelfEventRef = React.useRef(false);
  const profileIdRef = React.useRef<string | null>(null);
  const dirtyRef = React.useRef(false);
  const latestProfileRef = React.useRef<CareerProfile | null>(null);

  React.useEffect(() => {
    profileIdRef.current = profileId;
  }, [profileId]);

  React.useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  React.useEffect(() => {
    latestProfileRef.current = profile;
  }, [profile]);

  const emitProfileChanged = React.useCallback((id?: string, skipSelf = true) => {
    if (skipSelf) skipSelfEventRef.current = true;
    notifyActiveProfileChanged(id);
  }, []);

  const { loadProfile, persistProfile } = useProfilePersistence({
    profileIdRef,
    setProfile,
    setProfileId,
    setProfileLabel,
    setProfiles,
    setServerScore,
    setUpdatedAt,
    setLoading,
    setLoadError,
    setDirty,
    setSaveStatus,
    emitProfileChanged,
  });

  React.useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  React.useEffect(() => {
    const onActiveProfileChanged = () => {
      if (skipSelfEventRef.current) {
        skipSelfEventRef.current = false;
        return;
      }
      onExternalProfileChange?.();
      void loadProfile();
    };
    window.addEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onActiveProfileChanged);
    return () => window.removeEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onActiveProfileChanged);
  }, [loadProfile, onExternalProfileChange]);

  const { applyingImport, handleApplyImportedProfile } = useProfileImportApply({
    profile,
    profileIdRef,
    dirty,
    setProfile,
    setProfileId,
    setProfileLabel,
    setProfiles,
    setServerScore,
    setUpdatedAt,
    setDirty,
    setSaveStatus,
    emitProfileChanged,
  });

  React.useEffect(() => {
    if (!dirty || !profile || managerBusy || applyingImport) return;
    const timer = setTimeout(() => void persistProfile(profile, false), 1800);
    return () => clearTimeout(timer);
  }, [dirty, profile, managerBusy, applyingImport, persistProfile]);

  React.useEffect(
    () => () => {
      if (dirtyRef.current && latestProfileRef.current) {
        const query = profileIdRef.current
          ? `?profileId=${encodeURIComponent(profileIdRef.current)}`
          : '';
        dirtyRef.current = false;
        void fetch(`/api/profile${query}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify(latestProfileRef.current),
        }).catch(() => {});
      }
    },
    [],
  );

  React.useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty || saveStatus === 'saving' || saveStatus === 'dirty' || saveStatus === 'error') {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirty, saveStatus]);

  const updateProfile = React.useCallback((updater: (prev: CareerProfile) => CareerProfile) => {
    setProfile((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
    setSaveStatus('dirty');
  }, []);

  const handleExportJson = React.useCallback(() => {
    if (!profile) return;
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'ateliercv-career-profile.json');
    pushToast({
      title: t('profile.exportedToastTitle'),
      description: t('profile.exportedToastDesc'),
      tone: 'success',
    });
  }, [profile, pushToast, t]);

  return {
    profile,
    profileId,
    profileLabel,
    setProfileLabel,
    profiles,
    setProfiles,
    serverScore,
    updatedAt,
    loading,
    loadError,
    dirty,
    saveStatus,
    managerBusy,
    setManagerBusy,
    loadProfile,
    persistProfile,
    updateProfile,
    emitProfileChanged,
    handleExportJson,
    handleApplyImportedProfile,
  };
}
