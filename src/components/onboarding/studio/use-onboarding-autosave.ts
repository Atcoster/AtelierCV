import * as React from 'react';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import {
  hasSubstantialProfileData,
  type ImportReviewMeta,
  type OnboardingStage,
} from '../types';
import { AUTO_SAVE_DELAY_MS, writeOnboardingState } from './onboarding-storage';
import { putProfileToServer } from './onboarding-api';
import type { StudioRefs, StudioSetters } from './studio-types';

export interface UseOnboardingAutoSaveArgs {
  stage: OnboardingStage;
  activeProfileId: string | null;
  reviewMeta: ImportReviewMeta;
  profile: CareerProfile;
  isDirty: boolean;
  refs: StudioRefs;
  setters: StudioSetters;
  emitActiveProfileChanged: (nextProfileId?: string) => void;
}

export function useOnboardingAutoSave({
  stage,
  activeProfileId,
  reviewMeta,
  profile,
  isDirty,
  refs,
  setters,
  emitActiveProfileChanged,
}: UseOnboardingAutoSaveArgs) {
  const { t } = useI18n();

  React.useEffect(() => {
    if (!refs.hydratedRef.current) return;
    writeOnboardingState({
      stage,
      activeProfileId,
      reviewMeta,
      profile,
      updatedAt: new Date().toISOString(),
    });
  }, [stage, activeProfileId, reviewMeta, profile, refs]);

  React.useEffect(() => {
    if (!refs.hydratedRef.current || stage !== 'verify' || !isDirty) {
      return;
    }

    const seqAtSchedule = refs.editSeqRef.current;
    const timer = window.setTimeout(() => {
      void (async () => {
        setters.setAutoSaveStatus('saving');
        try {
          const saved = await putProfileToServer(
            refs.latestProfileRef.current,
            refs.activeProfileIdRef.current,
            t('create.saveProfileError'),
          );
          setters.setSavedMasterProfile(
            hasSubstantialProfileData(saved.profile) ? saved.profile : null,
          );
          if (saved.profileId) setters.setActiveProfileId(saved.profileId);
          if (saved.profiles) setters.setSavedProfiles(saved.profiles);
          if (refs.editSeqRef.current === seqAtSchedule) {
            setters.setIsDirty(false);
            setters.setAutoSaveStatus('saved');
          }
          emitActiveProfileChanged(saved.profileId ?? undefined);
        } catch {
          setters.setAutoSaveStatus('error');
        }
      })();
    }, AUTO_SAVE_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [stage, isDirty, profile, refs, setters, emitActiveProfileChanged, t]);
}
