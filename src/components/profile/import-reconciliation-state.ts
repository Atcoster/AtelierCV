import * as React from 'react';
import type { CareerProfile, ProfileDiagnostic, ProfileSummary } from '@/types';
import { useI18n } from '@/lib/i18n';
import { assessImportIdentity, computeImportMergePreview } from '@/lib/profile-import-guard';
import { smartMergeProfiles, type ProfileMergeChoices } from '@/lib/profile-merger';
import { fetchProfileById } from './profile-import-actions';

export type ImportReconciliationMode = 'merge' | 'replace' | 'new-profile';

export interface ImportReconciliationDecision {
  mode: ImportReconciliationMode;
  targetProfileId: string | null;
  targetProfile: CareerProfile;
  mergedProfile: CareerProfile;
  incomingProfile: CareerProfile;
  choices: ProfileMergeChoices;
  isDifferentPerson: boolean;
  switchedFromActive: boolean;
  targetPersonLabel: string;
}

export interface UseImportReconciliationStateOptions {
  baseProfile: CareerProfile;
  activeProfileId: string | null;
  incomingProfile: CareerProfile;
  savedProfiles: ProfileSummary[];
  isLikelyScanned?: boolean;
  diagnostics?: ProfileDiagnostic[];
  forceNewProfileDefault?: boolean;
}

export function useImportReconciliationState({
  baseProfile,
  activeProfileId,
  incomingProfile,
  savedProfiles,
  isLikelyScanned,
  diagnostics,
  forceNewProfileDefault = false,
}: UseImportReconciliationStateOptions) {
  const { t } = useI18n();
  const [retargetProfileId, setRetargetProfileId] = React.useState<string | null>(null);
  const [retargetProfile, setRetargetProfile] = React.useState<CareerProfile | null>(null);
  const [retargetError, setRetargetError] = React.useState<string | null>(null);
  const [retargeting, setRetargeting] = React.useState(false);
  const [mode, setModeState] = React.useState<ImportReconciliationMode>(forceNewProfileDefault ? 'new-profile' : 'merge');
  const [mismatchUnlocked, setMismatchUnlocked] = React.useState(false);
  const [replaceConfirmed, setReplaceConfirmed] = React.useState(false);
  const [headlineChoice, setHeadlineChoice] = React.useState<'keep' | 'incoming'>('keep');
  const [summaryChoice, setSummaryChoice] = React.useState<'keep' | 'incoming'>('keep');

  React.useEffect(() => {
    setRetargetProfileId(null);
    setRetargetProfile(null);
    setRetargetError(null);
    setMismatchUnlocked(false);
    setReplaceConfirmed(false);
    setModeState(forceNewProfileDefault ? 'new-profile' : 'merge');
  }, [incomingProfile, baseProfile, forceNewProfileDefault]);

  const effectiveBase = retargetProfile ?? baseProfile;
  const effectiveId = retargetProfileId ?? activeProfileId;

  const identity = React.useMemo(
    () => assessImportIdentity(effectiveBase, incomingProfile, { activeProfileId: effectiveId ?? undefined, savedProfiles, isLikelyScanned, diagnostics }),
    [effectiveBase, incomingProfile, effectiveId, savedProfiles, isLikelyScanned, diagnostics],
  );

  React.useEffect(() => {
    const initial = computeImportMergePreview(effectiveBase, incomingProfile);
    setHeadlineChoice(initial.headlineConflict?.recommended ?? 'keep');
    setSummaryChoice(initial.summaryConflict?.recommended ?? 'keep');
  }, [effectiveBase, incomingProfile, retargetProfileId]);

  React.useEffect(() => {
    if (identity.verdict === 'mismatch' && !mismatchUnlocked && mode !== 'new-profile') setModeState('new-profile');
  }, [identity.verdict, mismatchUnlocked, mode]);

  const preview = React.useMemo(
    () => computeImportMergePreview(effectiveBase, incomingProfile, { headline: headlineChoice, summary: summaryChoice }),
    [effectiveBase, incomingProfile, headlineChoice, summaryChoice],
  );

  const setMode = React.useCallback((nextMode: ImportReconciliationMode) => {
    setModeState(nextMode);
    if (nextMode !== 'replace') setReplaceConfirmed(false);
  }, []);

  const unlockMismatch = React.useCallback(() => { setMismatchUnlocked(true); setModeState('merge'); }, []);

  const handleRetargetProfile = React.useCallback(async (profileId: string) => {
    setRetargeting(true);
    setRetargetError(null);
    const fetched = await fetchProfileById(profileId);
    setRetargeting(false);
    if (!fetched) { setRetargetError(t('create.loadProfileError')); return; }
    setRetargetProfileId(profileId);
    setRetargetProfile(fetched);
    setModeState('merge');
    setMismatchUnlocked(false);
    setReplaceConfirmed(false);
  }, [t]);

  const targetSummary = savedProfiles.find((p) => p.id === effectiveId);
  const targetPersonLabel = effectiveBase.personalDetails.fullName.trim() || targetSummary?.label.trim() || targetSummary?.fullName.trim() || t('common.unnamedPerson');
  const incomingPersonLabel = incomingProfile.personalDetails.fullName.trim() || t('common.unnamedPerson');
  const retargetedName = retargetProfileId ? targetPersonLabel : null;

  const canApply = !retargeting
    && !(mode === 'replace' && (preview.replaceLoss.hasLoss || Boolean(isLikelyScanned)) && !replaceConfirmed)
    && !((mode === 'merge' || mode === 'replace') && identity.verdict === 'mismatch' && !mismatchUnlocked);

  const confirmButtonLabel = mode === 'new-profile'
    ? t('profile.reconcileApplyCreateBtn', { name: incomingPersonLabel })
    : t(mode === 'replace' ? 'profile.reconcileApplyReplaceBtn' : 'profile.reconcileApplyMergeBtn', { name: targetPersonLabel });

  const buildDecision = React.useCallback((): ImportReconciliationDecision => {
    const choices: ProfileMergeChoices = { headline: headlineChoice, summary: summaryChoice };
    const mergedProfile = mode === 'new-profile'
      ? incomingProfile
      : mode === 'merge' ? preview.mergedProfile : smartMergeProfiles(effectiveBase, incomingProfile, 'replace', choices);
    return {
      mode, targetProfileId: mode === 'new-profile' ? null : effectiveId, targetProfile: effectiveBase, mergedProfile,
      incomingProfile, choices, isDifferentPerson: identity.verdict === 'mismatch',
      switchedFromActive: Boolean(retargetProfileId && retargetProfileId !== activeProfileId),
      targetPersonLabel: mode === 'new-profile' ? incomingPersonLabel : targetPersonLabel,
    };
  }, [headlineChoice, summaryChoice, mode, incomingProfile, preview.mergedProfile, effectiveBase, effectiveId, identity.verdict, retargetProfileId, activeProfileId, incomingPersonLabel, targetPersonLabel]);

  return {
    effectiveBase, effectiveId, identity, preview, mode, setMode, mismatchUnlocked, unlockMismatch, replaceConfirmed,
    setReplaceConfirmed, headlineChoice, setHeadlineChoice, summaryChoice, setSummaryChoice, retargetProfileId,
    retargetedName, retargeting, retargetError, handleRetargetProfile, canApply, confirmButtonLabel, buildDecision,
  };
}
export type ImportReconciliationState = ReturnType<typeof useImportReconciliationState>;
