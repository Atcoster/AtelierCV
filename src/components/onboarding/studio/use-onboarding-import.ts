import * as React from 'react';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { assessImportIdentity } from '@/lib/profile-import-guard';
import { hasSubstantialCareerData } from '@/lib/profile-match-keys';
import { smartMergeProfiles } from '@/lib/profile-merger';
import type { ImportReconciliationDecision } from '@/components/profile/import-reconciliation-state';
import { applyReconciledImport } from '@/components/profile/profile-import-actions';
import type { CareerProfile, ProfileSummary } from '@/types';
import type { ImportReviewMeta } from '../types';
import { fetchProfilesAndActive, putProfileToServer } from './onboarding-api';
import {
  commitVerifiedImportState,
  getReconcileSuccessToast,
} from './onboarding-import-helpers';
import type { PendingReconcileState } from './onboarding-reconcile-dialog';
import type { StudioRefs, StudioSetters } from './studio-types';

export interface UseOnboardingImportArgs {
  profile: CareerProfile;
  savedMasterProfile: CareerProfile | null;
  savedProfiles: ProfileSummary[];
  importTargetMode: 'active' | 'new';
  isDirty: boolean;
  refs: StudioRefs;
  setters: StudioSetters;
  emitActiveProfileChanged: (nextProfileId?: string) => void;
}

export function useOnboardingImport({
  profile,
  savedMasterProfile,
  savedProfiles,
  importTargetMode,
  isDirty,
  refs,
  setters,
  emitActiveProfileChanged,
}: UseOnboardingImportArgs) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [pendingReconcile, setPendingReconcile] = React.useState<PendingReconcileState | null>(null);
  const [applyingReconcile, setApplyingReconcile] = React.useState(false);
  const [reconcileError, setReconcileError] = React.useState<string | null>(null);

  const clearPendingReconcile = React.useCallback(() => {
    setPendingReconcile(null);
    setReconcileError(null);
  }, []);

  const handleImportComplete = async (imported: CareerProfile, meta: ImportReviewMeta) => {
    let currentSavedProfiles = savedProfiles;
    let currentActiveId = refs.activeProfileIdRef.current;
    let currentMasterProfile = savedMasterProfile;
    if (!refs.hydratedRef.current) {
      const hydrated = await fetchProfilesAndActive();
      currentSavedProfiles = hydrated.profiles;
      currentActiveId = hydrated.activeProfileId;
      currentMasterProfile = hydrated.masterProfile;
      setters.setSavedProfiles(hydrated.profiles);
      setters.setActiveProfileId(hydrated.activeProfileId);
      refs.activeProfileIdRef.current = hydrated.activeProfileId;
      setters.setSavedMasterProfile(hydrated.masterProfile);
      refs.hydratedRef.current = true;
    }

    const baseCandidate = hasSubstantialCareerData(profile)
      ? profile
      : currentMasterProfile && hasSubstantialCareerData(currentMasterProfile)
        ? currentMasterProfile
        : null;

    const identity = assessImportIdentity(baseCandidate ?? profile, imported, {
      activeProfileId: currentActiveId ?? undefined,
      savedProfiles: currentSavedProfiles,
      isLikelyScanned: meta.isLikelyScanned,
      diagnostics: meta.diagnostics,
    });

    if (!baseCandidate && !identity.matchedOtherProfile && importTargetMode === 'active') {
      const nextProfile = smartMergeProfiles(profile, imported, 'replace');
      const nextMeta: ImportReviewMeta = { ...meta, mergedWithExisting: false };
      refs.editSeqRef.current += 1;
      const importSeq = refs.editSeqRef.current;

      setters.setProfile(nextProfile);
      setters.setReviewMeta(nextMeta);
      setters.setSaveError(null);
      setters.setHasLocalDraft(false);
      setters.setAutoSaveStatus('saving');
      setters.setStage('verify');

      try {
        const saved = await putProfileToServer(
          nextProfile,
          currentActiveId,
          t('create.saveProfileError'),
        );
        if (refs.editSeqRef.current === importSeq) {
          setters.setProfile(saved.profile);
          setters.setIsDirty(false);
          setters.setAutoSaveStatus('saved');
        }
        commitVerifiedImportState({
          profile: saved.profile,
          profileId: saved.profileId,
          profiles: saved.profiles,
          reviewMeta: nextMeta,
          refs,
          setters,
          emitActiveProfileChanged,
        });
        pushToast({ tone: 'success', title: t('common.autoSavedImportToast') });
      } catch (err) {
        setters.setIsDirty(true);
        setters.setAutoSaveStatus('error');
        pushToast({
          tone: 'warning',
          title: t('create.savedLocallyTitle'),
          description: err instanceof Error ? err.message : t('create.savedLocallyDesc'),
        });
      }
      return;
    }

    setReconcileError(null);
    setPendingReconcile({
      imported,
      meta,
      baseProfile: baseCandidate ?? profile,
      forceNewProfileDefault: importTargetMode === 'new' && !identity.matchedOtherProfile,
    });
  };

  const handleConfirmReconcile = async (decision: ImportReconciliationDecision) => {
    if (!pendingReconcile || applyingReconcile) return;
    setApplyingReconcile(true);
    setReconcileError(null);
    try {
      const result = await applyReconciledImport({
        decision,
        activeProfile: profile,
        activeProfileId: refs.activeProfileIdRef.current,
        isDirty,
        fallbackLabel: pendingReconcile.meta.sourceLabel,
      });
      const nextMeta: ImportReviewMeta = {
        ...pendingReconcile.meta,
        mergedWithExisting:
          decision.mode === 'merge' && hasSubstantialCareerData(pendingReconcile.baseProfile),
      };
      refs.editSeqRef.current += 1;
      setters.setProfile(result.profile);
      setters.setReviewMeta(nextMeta);
      setters.setImportTargetMode('active');
      setters.setIsDirty(false);
      setters.setSaveError(null);
      setters.setHasLocalDraft(false);
      setters.setAutoSaveStatus('saved');

      commitVerifiedImportState({
        profile: result.profile,
        profileId: result.profileId,
        profiles: result.profiles,
        reviewMeta: nextMeta,
        refs,
        setters,
        emitActiveProfileChanged,
      });
      pushToast({
        tone: 'success',
        ...getReconcileSuccessToast(result.action, result.label, decision.mode, t),
      });
      setPendingReconcile(null);
      setters.setStage('verify');
    } catch (err) {
      setReconcileError(err instanceof Error ? err.message : t('create.saveProfileError'));
    } finally {
      setApplyingReconcile(false);
    }
  };

  return {
    pendingReconcile,
    applyingReconcile,
    reconcileError,
    clearPendingReconcile,
    handleImportComplete,
    handleConfirmReconcile,
  };
}
