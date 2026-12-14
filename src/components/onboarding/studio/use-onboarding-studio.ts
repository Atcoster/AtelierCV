import * as React from 'react';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, ProfileSummary } from '@/types';
import {
  createEmptyCareerProfile,
  type ImportReviewMeta,
  type InitialOpportunityContext,
  type OnboardingStage,
} from '../types';
import {
  ACTIVE_PROFILE_CHANGED_EVENT,
  type AutoSaveStatus,
} from './onboarding-storage';
import type { StudioRefs, StudioSetters } from './studio-types';
import { useOnboardingHydration } from './use-onboarding-hydration';
import { useOnboardingAutoSave } from './use-onboarding-autosave';
import { useOnboardingImport } from './use-onboarding-import';
import { useOnboardingActions } from './use-onboarding-actions';

export function useOnboardingStudio(initialOpportunity?: InitialOpportunityContext) {
  const { t } = useI18n();
  const [stage, setStage] = React.useState<OnboardingStage>('source');
  const [profile, setProfile] = React.useState<CareerProfile>(() => createEmptyCareerProfile());
  const [reviewMeta, setReviewMeta] = React.useState<ImportReviewMeta>({
    sourceLabel: t('create.sourceLabelManual'),
    warnings: [],
    diagnostics: [],
  });
  const [isDirty, setIsDirty] = React.useState(false);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [hasLocalDraft, setHasLocalDraft] = React.useState(false);
  const [savedMasterProfile, setSavedMasterProfile] = React.useState<CareerProfile | null>(null);
  const [savedProfiles, setSavedProfiles] = React.useState<ProfileSummary[]>([]);
  const [activeProfileId, setActiveProfileId] = React.useState<string | null>(null);
  const [importTargetMode, setImportTargetMode] = React.useState<'active' | 'new'>('active');
  const [autoSaveStatus, setAutoSaveStatus] = React.useState<AutoSaveStatus>('idle');

  const hydratedRef = React.useRef(false);
  const restoredToastShownRef = React.useRef(false);
  const isSelfDispatchRef = React.useRef(false);
  const editSeqRef = React.useRef(0);
  const latestProfileRef = React.useRef(profile);
  const activeProfileIdRef = React.useRef(activeProfileId);

  latestProfileRef.current = profile;
  activeProfileIdRef.current = activeProfileId;

  const refs = React.useMemo<StudioRefs>(
    () => ({
      hydratedRef,
      restoredToastShownRef,
      isSelfDispatchRef,
      editSeqRef,
      latestProfileRef,
      activeProfileIdRef,
    }),
    [],
  );

  const setters = React.useMemo<StudioSetters>(
    () => ({
      setStage,
      setProfile,
      setReviewMeta,
      setIsDirty,
      setSavingProfile,
      setSaveError,
      setHasLocalDraft,
      setSavedMasterProfile,
      setSavedProfiles,
      setActiveProfileId,
      setImportTargetMode,
      setAutoSaveStatus,
    }),
    [],
  );

  const emitActiveProfileChanged = React.useCallback((nextProfileId?: string) => {
    isSelfDispatchRef.current = true;
    try {
      window.dispatchEvent(
        new CustomEvent(ACTIVE_PROFILE_CHANGED_EVENT, {
          detail: { profileId: nextProfileId },
        }),
      );
    } finally {
      isSelfDispatchRef.current = false;
    }
  }, []);

  const importState = useOnboardingImport({
    profile,
    savedMasterProfile,
    savedProfiles,
    importTargetMode,
    isDirty,
    refs,
    setters,
    emitActiveProfileChanged,
  });

  useOnboardingHydration(refs, setters, importState.clearPendingReconcile);

  useOnboardingAutoSave({
    stage,
    activeProfileId,
    reviewMeta,
    profile,
    isDirty,
    refs,
    setters,
    emitActiveProfileChanged,
  });

  const actions = useOnboardingActions({
    stage,
    profile,
    activeProfileId,
    initialOpportunity,
    refs,
    setters,
    emitActiveProfileChanged,
  });

  return {
    stage,
    setStage,
    profile,
    reviewMeta,
    isDirty,
    savingProfile,
    saveError,
    hasLocalDraft,
    savedMasterProfile,
    savedProfiles,
    activeProfileId,
    activeProfileIdRef,
    importTargetMode,
    setImportTargetMode,
    autoSaveStatus,
    ...importState,
    ...actions,
  };
}
