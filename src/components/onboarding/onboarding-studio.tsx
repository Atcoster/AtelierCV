import * as React from 'react';
import { computeProfileCompletion } from '@/components/dashboard/formatters';
import { DiagnosticReviewStep } from './diagnostic-review-step';
import { OpportunityStep } from './opportunity-step';
import { ProfileSourceStep } from './profile-source-step';
import {
  hasSubstantialProfileData,
  type InitialOpportunityContext,
  type ProfileSourceMode,
} from './types';
import {
  FastTrackMasterBanner,
  OnboardingStepperHeader,
} from './studio/onboarding-stepper-header';
import { OnboardingReconcileDialog } from './studio/onboarding-reconcile-dialog';
import { useOnboardingStudio } from './studio/use-onboarding-studio';

export interface OnboardingStudioProps {
  initialSource?: ProfileSourceMode;
  initialOpportunity?: InitialOpportunityContext;
}

export function OnboardingStudio({ initialSource, initialOpportunity }: OnboardingStudioProps) {
  const studio = useOnboardingStudio(initialOpportunity);
  const fastTrackedRef = React.useRef(false);
  const hasSavedMasterProfile = Boolean(
    studio.savedMasterProfile && hasSubstantialProfileData(studio.savedMasterProfile),
  );

  React.useEffect(() => {
    if (fastTrackedRef.current || studio.stage !== 'source') return;
    if (!hasSavedMasterProfile || !studio.savedMasterProfile) return;
    const hasOpportunityContext = Boolean(
      initialOpportunity?.applicationId ||
        initialOpportunity?.companyName ||
        initialOpportunity?.roleTitle,
    );
    if (initialSource === 'existing' || hasOpportunityContext) {
      fastTrackedRef.current = true;
      studio.handleUseExistingProfile(studio.savedMasterProfile);
    }
  }, [hasSavedMasterProfile, initialOpportunity, initialSource, studio]);
  const savedProfileCompletion = React.useMemo(
    () =>
      studio.savedMasterProfile ? computeProfileCompletion(studio.savedMasterProfile) : 0,
    [studio.savedMasterProfile],
  );

  return (
    <div className="w-full space-y-4 pb-8">
      <OnboardingStepperHeader
        stage={studio.stage}
        autoSaveStatus={studio.autoSaveStatus}
        onSelectStage={studio.setStage}
      />

      {studio.stage === 'source' && (
        <div className="space-y-4">
          {hasSavedMasterProfile && studio.savedMasterProfile && (
            <FastTrackMasterBanner
              completionPct={savedProfileCompletion}
              onContinue={() => studio.handleUseExistingProfile(studio.savedMasterProfile!)}
            />
          )}

          <ProfileSourceStep
            initialMode={initialSource}
            profile={studio.profile}
            onProfileChange={studio.handleProfileChange}
            onImportComplete={studio.handleImportComplete}
            onUseExistingProfile={studio.handleUseExistingProfile}
            onWizardComplete={studio.handleWizardComplete}
            onSaveDraftForLater={studio.handleSaveForLater}
            savingForLater={studio.savingProfile}
            hasLocalDraft={studio.hasLocalDraft}
            onResumeDraft={studio.handleResumeDraft}
            savedProfiles={studio.savedProfiles}
            activeProfileId={studio.activeProfileId}
            importTargetMode={studio.importTargetMode}
            onImportTargetModeChange={studio.setImportTargetMode}
          />
        </div>
      )}

      {studio.stage === 'verify' && (
        <DiagnosticReviewStep
          profile={studio.profile}
          meta={studio.reviewMeta}
          onChange={studio.handleProfileChange}
          onSaveAndContinue={studio.handleSaveVerifiedAndContinue}
          onBack={() => studio.setStage('source')}
          onCombineSource={() => studio.setStage('source')}
          saving={studio.savingProfile}
          saveError={studio.saveError}
          isDirty={studio.isDirty}
        />
      )}

      {studio.stage === 'opportunity' && (
        <OpportunityStep
          profile={studio.profile}
          initialOpportunity={initialOpportunity}
          onBackToVerify={() => studio.setStage('verify')}
          onGenerated={studio.handleGenerated}
        />
      )}

      {studio.pendingReconcile && (
        <OnboardingReconcileDialog
          pending={studio.pendingReconcile}
          savedProfiles={studio.savedProfiles}
          activeProfileId={studio.activeProfileIdRef.current ?? studio.activeProfileId}
          applying={studio.applyingReconcile}
          error={studio.reconcileError}
          onClose={studio.clearPendingReconcile}
          onConfirm={studio.handleConfirmReconcile}
        />
      )}
    </div>
  );
}
