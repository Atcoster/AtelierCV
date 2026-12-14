import * as React from 'react';
import type { CareerProfile, ProfileSummary } from '@/types';
import { CareerProfileSchema } from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { computeProfileCompletion } from '@/components/dashboard/formatters';
import {
  fetchActiveProfileRecord,
  saveActiveProfileRecord,
  type ProfileApiPayload,
  type ProfileSaveStatus,
} from './profile-api-actions';

export interface UseProfilePersistenceArgs {
  profileIdRef: React.MutableRefObject<string | null>;
  setProfile: React.Dispatch<React.SetStateAction<CareerProfile | null>>;
  setProfileId: (id: string | null) => void;
  setProfileLabel: (label: string) => void;
  setProfiles: (profiles: ProfileSummary[]) => void;
  setServerScore: (score: number) => void;
  setUpdatedAt: (updatedAt: string | null) => void;
  setLoading: (loading: boolean) => void;
  setLoadError: (err: string | null) => void;
  setDirty: (dirty: boolean) => void;
  setSaveStatus: (status: ProfileSaveStatus) => void;
  emitProfileChanged: (id?: string, skipSelf?: boolean) => void;
}

export function useProfilePersistence({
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
}: UseProfilePersistenceArgs) {
  const { t } = useI18n();
  const { pushToast } = useToast();

  const applyRecordMetadata = React.useCallback(
    (data: ProfileApiPayload, fallbackProfile: CareerProfile, fallbackUpdatedAt: string | null) => {
      const resolvedId = data.profileId ?? data.record?.id;
      if (resolvedId) {
        profileIdRef.current = resolvedId;
        setProfileId(resolvedId);
      }
      const nextLabel = data.label ?? data.record?.label;
      if (typeof nextLabel === 'string') {
        setProfileLabel(nextLabel);
      }
      if (Array.isArray(data.profiles)) {
        setProfiles(data.profiles);
      }
      setServerScore(
        data.record?.completenessScore ??
          data.completenessScore ??
          computeProfileCompletion(fallbackProfile),
      );
      setUpdatedAt(data.record?.updatedAt ?? data.updatedAt ?? fallbackUpdatedAt);
    },
    [profileIdRef, setProfileId, setProfileLabel, setProfiles, setServerScore, setUpdatedAt],
  );

  const loadProfile = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchActiveProfileRecord(t('profile.loadFailedError'));
      const rawProfile = data.record?.profile ?? data.profile ?? {};
      const parsed = CareerProfileSchema.parse(rawProfile);
      const nextId = data.profileId ?? data.record?.id ?? null;
      profileIdRef.current = nextId;
      setProfile(parsed);
      setProfileId(nextId);
      setProfileLabel(data.label ?? data.record?.label ?? '');
      setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
      applyRecordMetadata(data, parsed, parsed.updatedAt ?? null);
      setDirty(false);
      setSaveStatus('saved');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('profile.loadFailedError'));
    } finally {
      setLoading(false);
    }
  }, [
    applyRecordMetadata,
    profileIdRef,
    setDirty,
    setLoadError,
    setLoading,
    setProfile,
    setProfileId,
    setProfileLabel,
    setProfiles,
    setSaveStatus,
    t,
  ]);

  const persistProfile = React.useCallback(
    async (profileToSave: CareerProfile, showSuccessToast = false) => {
      setSaveStatus('saving');
      try {
        const data = await saveActiveProfileRecord(
          profileIdRef.current,
          profileToSave,
          t('profile.saveFailedError'),
        );
        const savedProfile = CareerProfileSchema.parse(
          data.record?.profile ?? data.profile ?? profileToSave,
        );
        if (data.diagnostics) {
          setProfile((prev) => (prev ? { ...prev, diagnostics: data.diagnostics! } : prev));
        }
        applyRecordMetadata(data, savedProfile, new Date().toISOString());
        setDirty(false);
        setSaveStatus('saved');
        emitProfileChanged(data.profileId ?? data.record?.id ?? undefined, true);
        if (showSuccessToast) {
          pushToast({
            title: t('profile.savedToastTitle'),
            description: t('profile.savedToastDesc'),
            tone: 'success',
          });
        }
      } catch (err) {
        setSaveStatus('error');
        pushToast({
          title: t('profile.saveFailed'),
          description: err instanceof Error ? err.message : t('profile.saveFailedError'),
          tone: 'error',
        });
      }
    },
    [
      applyRecordMetadata,
      emitProfileChanged,
      profileIdRef,
      pushToast,
      setDirty,
      setProfile,
      setSaveStatus,
      t,
    ],
  );

  return { loadProfile, persistProfile };
}
