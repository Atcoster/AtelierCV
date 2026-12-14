import type * as React from 'react';
import type { CareerProfile, ProfileSummary } from '@/types';
import type { ImportReviewMeta, OnboardingStage } from '../types';
import type { AutoSaveStatus } from './onboarding-storage';

export interface StudioRefs {
  hydratedRef: React.MutableRefObject<boolean>;
  restoredToastShownRef: React.MutableRefObject<boolean>;
  isSelfDispatchRef: React.MutableRefObject<boolean>;
  editSeqRef: React.MutableRefObject<number>;
  latestProfileRef: React.MutableRefObject<CareerProfile>;
  activeProfileIdRef: React.MutableRefObject<string | null>;
}

export interface StudioSetters {
  setStage: (stage: OnboardingStage) => void;
  setProfile: (profile: CareerProfile) => void;
  setReviewMeta: (meta: ImportReviewMeta) => void;
  setIsDirty: (dirty: boolean) => void;
  setSavingProfile: (saving: boolean) => void;
  setSaveError: (err: string | null) => void;
  setHasLocalDraft: (hasDraft: boolean) => void;
  setSavedMasterProfile: (profile: CareerProfile | null) => void;
  setSavedProfiles: (profiles: ProfileSummary[]) => void;
  setActiveProfileId: (id: string | null) => void;
  setImportTargetMode: (mode: 'active' | 'new') => void;
  setAutoSaveStatus: (status: AutoSaveStatus) => void;
}
