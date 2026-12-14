import { useNavigate } from 'react-router';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import {
  hasSubstantialProfileData,
  type InitialOpportunityContext,
  type OnboardingStage,
} from '../types';
import {
  clearOnboardingStorage,
  parseSavedOnboardingState,
  readLegacyDraft,
  STATE_STORAGE_KEY,
} from './onboarding-storage';
import { putProfileToServer } from './onboarding-api';
import type { StudioRefs, StudioSetters } from './studio-types';

export interface UseOnboardingActionsArgs {
  stage: OnboardingStage;
  profile: CareerProfile;
  activeProfileId: string | null;
  initialOpportunity?: InitialOpportunityContext;
  refs: StudioRefs;
  setters: StudioSetters;
  emitActiveProfileChanged: (nextProfileId?: string) => void;
}

export function useOnboardingActions({
  stage,
  profile,
  activeProfileId,
  initialOpportunity,
  refs,
  setters,
  emitActiveProfileChanged,
}: UseOnboardingActionsArgs) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { pushToast } = useToast();

  const handleProfileChange = (next: CareerProfile) => {
    refs.editSeqRef.current += 1;
    setters.setProfile(next);
    setters.setIsDirty(true);
    if (stage === 'verify') setters.setAutoSaveStatus('idle');
  };

  const handleResumeDraft = () => {
    try {
      const saved = parseSavedOnboardingState(
        localStorage.getItem(STATE_STORAGE_KEY),
        t('create.sourceLabelManual'),
      );
      if (saved && hasSubstantialProfileData(saved.profile)) {
        refs.editSeqRef.current += 1;
        setters.setProfile(saved.profile);
        setters.setReviewMeta(saved.reviewMeta);
        setters.setIsDirty(true);
        return;
      }
      const legacy = readLegacyDraft();
      if (legacy) {
        refs.editSeqRef.current += 1;
        setters.setProfile(legacy);
        setters.setIsDirty(true);
      }
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  };

  const handleSaveForLater = async () => {
    setters.setSavingProfile(true);
    setters.setAutoSaveStatus('saving');
    try {
      const saved = await putProfileToServer(
        profile,
        activeProfileId,
        t('create.saveDraftError'),
      );
      if (saved.profileId) setters.setActiveProfileId(saved.profileId);
      if (saved.profiles) setters.setSavedProfiles(saved.profiles);
      setters.setIsDirty(false);
      setters.setAutoSaveStatus('saved');
      emitActiveProfileChanged(saved.profileId ?? undefined);
      pushToast({
        tone: 'success',
        title: t('create.progressSavedTitle'),
        description: t('create.progressSavedDesc'),
      });
    } catch (err) {
      setters.setAutoSaveStatus('error');
      pushToast({
        tone: 'warning',
        title: t('create.savedLocallyTitle'),
        description: err instanceof Error ? err.message : t('create.savedLocallyDesc'),
      });
    } finally {
      setters.setSavingProfile(false);
    }
  };

  const handleUseExistingProfile = (existing: CareerProfile) => {
    refs.editSeqRef.current += 1;
    setters.setProfile(existing);
    setters.setReviewMeta({
      sourceLabel: t('create.sourceLabelMaster'),
      warnings: [],
      diagnostics: existing.diagnostics ?? [],
    });
    setters.setIsDirty(false);
    setters.setAutoSaveStatus('saved');
    setters.setStage('opportunity');
  };

  const handleWizardComplete = () => {
    setters.setReviewMeta({
      sourceLabel: t('create.sourceLabelGuided'),
      warnings: [],
      diagnostics: profile.diagnostics ?? [],
    });
    void handleSaveVerifiedAndContinue();
  };

  const handleSaveVerifiedAndContinue = async () => {
    setters.setSavingProfile(true);
    setters.setSaveError(null);
    setters.setAutoSaveStatus('saving');
    try {
      const saved = await putProfileToServer(
        profile,
        activeProfileId,
        t('create.saveProfileError'),
      );
      refs.editSeqRef.current += 1;
      setters.setProfile(saved.profile);
      setters.setSavedMasterProfile(
        hasSubstantialProfileData(saved.profile) ? saved.profile : null,
      );
      if (saved.profileId) setters.setActiveProfileId(saved.profileId);
      if (saved.profiles) setters.setSavedProfiles(saved.profiles);
      setters.setIsDirty(false);
      setters.setAutoSaveStatus('saved');
      setters.setHasLocalDraft(false);
      emitActiveProfileChanged(saved.profileId ?? undefined);
      pushToast({
        tone: 'success',
        title: t('create.profileVerifiedTitle'),
        description: t('create.profileVerifiedDesc'),
      });
      setters.setStage('opportunity');
    } catch (err) {
      setters.setAutoSaveStatus('error');
      setters.setSaveError(err instanceof Error ? err.message : t('create.saveVerifiedError'));
    } finally {
      setters.setSavingProfile(false);
    }
  };

  const handleGenerated = async (cvId: string) => {
    if (initialOpportunity?.applicationId) {
      await fetch(`/api/applications/${initialOpportunity.applicationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cvId }),
      }).catch(() => undefined);
    }
    refs.hydratedRef.current = false;
    clearOnboardingStorage();
    pushToast({
      tone: 'success',
      title: t('create.cvGeneratedTitle'),
      description: t('create.cvGeneratedDesc'),
    });
    navigate(`/editor/${cvId}`);
  };

  return {
    handleProfileChange,
    handleResumeDraft,
    handleSaveForLater,
    handleUseExistingProfile,
    handleWizardComplete,
    handleSaveVerifiedAndContinue,
    handleGenerated,
  };
}
