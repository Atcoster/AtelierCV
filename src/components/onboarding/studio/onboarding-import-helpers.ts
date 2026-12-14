import type { ImportReconciliationDecision } from '@/components/profile/import-reconciliation-state';
import { hasSubstantialCareerData } from '@/lib/profile-match-keys';
import type { CareerProfile, ProfileSummary } from '@/types';
import type { ImportReviewMeta } from '../types';
import { writeOnboardingState } from './onboarding-storage';
import type { StudioRefs, StudioSetters } from './studio-types';

export function commitVerifiedImportState(params: {
  profile: CareerProfile;
  profileId: string | null | undefined;
  profiles?: ProfileSummary[];
  reviewMeta: ImportReviewMeta;
  refs: StudioRefs;
  setters: StudioSetters;
  emitActiveProfileChanged: (nextProfileId?: string) => void;
}) {
  const { profile, profileId, profiles, reviewMeta, refs, setters, emitActiveProfileChanged } =
    params;

  setters.setSavedMasterProfile(hasSubstantialCareerData(profile) ? profile : null);
  if (profileId) {
    refs.activeProfileIdRef.current = profileId;
    setters.setActiveProfileId(profileId);
  }
  if (Array.isArray(profiles)) setters.setSavedProfiles(profiles);

  writeOnboardingState({
    stage: 'verify',
    activeProfileId: profileId ?? null,
    reviewMeta,
    profile,
    updatedAt: new Date().toISOString(),
  });
  emitActiveProfileChanged(profileId ?? undefined);
}

export function getReconcileSuccessToast(
  action: 'switched' | 'created' | 'updated',
  label: string,
  mode: ImportReconciliationDecision['mode'],
  t: (key: string, vars?: Record<string, string | number>) => string,
): { title: string; description: string } {
  if (action === 'switched') {
    return {
      title: t('profile.reconcileSwitchedToastTitle', { name: label }),
      description: t('profile.reconcileSwitchedToastDesc', { name: label }),
    };
  }
  if (action === 'created') {
    return {
      title: t('common.personCreatedToast', { name: label }),
      description: t('common.autoSavedImportToast'),
    };
  }
  return {
    title: t('profile.importAppliedToastTitle'),
    description:
      mode === 'replace'
        ? t('profile.importAppliedReplaceDesc')
        : t('profile.importAppliedMergeDesc'),
  };
}
