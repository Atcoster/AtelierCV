import * as React from 'react';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { createEmptyCareerProfile, hasSubstantialProfileData } from '../types';
import {
  ACTIVE_PROFILE_CHANGED_EVENT,
  parseSavedOnboardingState,
  readLegacyDraft,
  STATE_STORAGE_KEY,
} from './onboarding-storage';
import { fetchProfilesAndActive } from './onboarding-api';
import type { StudioRefs, StudioSetters } from './studio-types';

export function useOnboardingHydration(
  refs: StudioRefs,
  setters: StudioSetters,
  clearPendingReconcile: () => void,
) {
  const { t } = useI18n();
  const { pushToast } = useToast();

  React.useEffect(() => {
    let cancelled = false;
    const savedState = (() => {
      try {
        return parseSavedOnboardingState(
          localStorage.getItem(STATE_STORAGE_KEY),
          t('create.sourceLabelManual'),
        );
      } catch {
        return null;
      }
    })();
    const legacyDraft = savedState ? null : readLegacyDraft();

    void fetchProfilesAndActive().then(
      ({ profiles, activeProfileId: serverActiveId, masterProfile }) => {
        if (cancelled) return;
        setters.setSavedProfiles(profiles);
        setters.setActiveProfileId(serverActiveId);
        setters.setSavedMasterProfile(masterProfile);

        const matchesActiveProfile =
          !savedState?.activeProfileId ||
          !serverActiveId ||
          savedState.activeProfileId === serverActiveId;

        if (
          savedState &&
          (savedState.stage === 'verify' || savedState.stage === 'opportunity') &&
          hasSubstantialProfileData(savedState.profile) &&
          matchesActiveProfile
        ) {
          setters.setStage(savedState.stage);
          setters.setProfile(savedState.profile);
          setters.setReviewMeta(savedState.reviewMeta);
          setters.setIsDirty(false);
          setters.setAutoSaveStatus(savedState.stage === 'verify' ? 'saved' : 'idle');
          if (!refs.restoredToastShownRef.current) {
            refs.restoredToastShownRef.current = true;
            pushToast({ tone: 'info', title: t('create.restoredSessionToast') });
          }
        } else if (
          (savedState &&
            savedState.stage === 'source' &&
            hasSubstantialProfileData(savedState.profile) &&
            matchesActiveProfile) ||
          legacyDraft
        ) {
          setters.setHasLocalDraft(true);
        }

        refs.hydratedRef.current = true;
      },
    );

    return () => {
      cancelled = true;
    };
  }, [pushToast, t, refs, setters]);

  React.useEffect(() => {
    const handleExternalProfileSwitch = () => {
      if (refs.isSelfDispatchRef.current) return;
      clearPendingReconcile();
      void fetchProfilesAndActive().then(
        ({ profiles, activeProfileId: serverActiveId, masterProfile }) => {
          refs.editSeqRef.current += 1;
          setters.setSavedProfiles(profiles);
          setters.setActiveProfileId(serverActiveId);
          setters.setSavedMasterProfile(masterProfile);
          setters.setProfile(masterProfile ?? createEmptyCareerProfile());
          setters.setReviewMeta({
            sourceLabel: t('create.sourceLabelMaster'),
            warnings: [],
            diagnostics: masterProfile?.diagnostics ?? [],
          });
          setters.setIsDirty(false);
          setters.setSaveError(null);
          setters.setAutoSaveStatus('idle');
          setters.setStage('source');
        },
      );
    };

    window.addEventListener(ACTIVE_PROFILE_CHANGED_EVENT, handleExternalProfileSwitch);
    return () => {
      window.removeEventListener(ACTIVE_PROFILE_CHANGED_EVENT, handleExternalProfileSwitch);
    };
  }, [t, refs, setters, clearPendingReconcile]);
}
