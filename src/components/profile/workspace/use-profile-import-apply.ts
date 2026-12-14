import * as React from 'react';
import type { CareerProfile, ProfileSummary } from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { computeProfileCompletion } from '@/components/dashboard/formatters';
import type { ImportReconciliationDecision } from '../import-reconciliation-state';
import { applyReconciledImport } from '../profile-import-actions';
import type { ProfileSaveStatus } from './profile-api-actions';

export interface UseProfileImportApplyArgs {
  profile: CareerProfile | null;
  profileIdRef: React.MutableRefObject<string | null>;
  dirty: boolean;
  setProfile: React.Dispatch<React.SetStateAction<CareerProfile | null>>;
  setProfileId: (id: string | null) => void;
  setProfileLabel: (label: string) => void;
  setProfiles: (profiles: ProfileSummary[]) => void;
  setServerScore: (score: number) => void;
  setUpdatedAt: (updatedAt: string | null) => void;
  setDirty: (dirty: boolean) => void;
  setSaveStatus: (status: ProfileSaveStatus) => void;
  emitProfileChanged: (id?: string, skipSelf?: boolean) => void;
}

export function useProfileImportApply({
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
}: UseProfileImportApplyArgs) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [applyingImport, setApplyingImport] = React.useState(false);

  const handleApplyImportedProfile = React.useCallback(
    async (decision: ImportReconciliationDecision) => {
      if (!profile) return;
      setApplyingImport(true);
      try {
        const result = await applyReconciledImport({
          decision,
          activeProfile: profile,
          activeProfileId: profileIdRef.current,
          isDirty: dirty,
          fallbackLabel: t('common.unnamedPerson'),
        });
        setProfile(result.profile);
        if (result.profileId) {
          profileIdRef.current = result.profileId;
          setProfileId(result.profileId);
        }
        setProfileLabel(result.label);
        if (Array.isArray(result.profiles)) setProfiles(result.profiles);
        setServerScore(computeProfileCompletion(result.profile));
        setUpdatedAt(result.profile.updatedAt ?? new Date().toISOString());
        setDirty(false);
        setSaveStatus('saved');
        emitProfileChanged(result.profileId ?? undefined, true);

        if (result.action === 'switched') {
          pushToast({
            title: t('profile.reconcileSwitchedToastTitle', { name: result.label }),
            description: t('profile.reconcileSwitchedToastDesc', { name: result.label }),
            tone: 'success',
          });
        } else if (result.action === 'created') {
          pushToast({
            title: t('common.personCreatedToast', { name: result.label }),
            description: t('common.autoSavedImportToast'),
            tone: 'success',
          });
        } else {
          pushToast({
            title: t('profile.importAppliedToastTitle'),
            description:
              decision.mode === 'replace'
                ? t('profile.importAppliedReplaceDesc')
                : t('profile.importAppliedMergeDesc'),
            tone: 'success',
          });
        }
      } finally {
        setApplyingImport(false);
      }
    },
    [
      dirty,
      emitProfileChanged,
      profile,
      profileIdRef,
      pushToast,
      setDirty,
      setProfile,
      setProfileId,
      setProfileLabel,
      setProfiles,
      setSaveStatus,
      setServerScore,
      setUpdatedAt,
      t,
    ],
  );

  return { applyingImport, handleApplyImportedProfile };
}
