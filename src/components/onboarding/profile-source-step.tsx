import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import type { CareerProfile, ProfileSummary } from '@/types';
import { useI18n } from '@/lib/i18n';
import { ScratchWizard } from './scratch-wizard';
import { hasSubstantialProfileData, type ImportReviewMeta, type ProfileSourceMode } from './types';
import { SourceTargetBar } from './source/source-target-bar';
import { UploadImportCard } from './source/upload-import-card';
import { ExistingProfileCard } from './source/existing-profile-card';
import { useProfileSourceState } from './source/use-profile-source-state';

export interface ProfileSourceStepProps {
  initialMode?: ProfileSourceMode;
  profile: CareerProfile;
  onProfileChange: (next: CareerProfile) => void;
  onImportComplete: (imported: CareerProfile, meta: ImportReviewMeta) => void | Promise<void>;
  onUseExistingProfile: (existing: CareerProfile) => void;
  onWizardComplete: () => void;
  onSaveDraftForLater: () => Promise<void>;
  savingForLater?: boolean;
  hasLocalDraft?: boolean;
  onResumeDraft?: () => void;
  savedProfiles?: ProfileSummary[];
  activeProfileId?: string | null;
  importTargetMode?: 'active' | 'new';
  onImportTargetModeChange?: (mode: 'active' | 'new') => void;
}

export function ProfileSourceStep({
  initialMode,
  profile,
  onProfileChange,
  onImportComplete,
  onUseExistingProfile,
  onWizardComplete,
  onSaveDraftForLater,
  savingForLater = false,
  hasLocalDraft = false,
  onResumeDraft,
  savedProfiles,
  activeProfileId,
  importTargetMode = 'active',
  onImportTargetModeChange,
}: ProfileSourceStepProps) {
  const { t } = useI18n();
  const state = useProfileSourceState({
    initialMode,
    profile,
    savedProfiles,
    activeProfileId,
    onImportComplete,
  });

  const hasExistingProfile = Boolean(
    state.existingRecord?.profile && hasSubstantialProfileData(state.existingRecord.profile),
  );
  const showTargetPicker = (savedProfiles?.length ?? 0) > 1;

  if (state.wizardOpen) {
    return (
      <ScratchWizard
        profile={profile}
        onChange={onProfileChange}
        onComplete={onWizardComplete}
        onSaveForLater={onSaveDraftForLater}
        savingForLater={savingForLater}
        onBackToSources={() => state.setWizardOpen(false)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {hasLocalDraft && onResumeDraft && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-tint)] px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--accent-fg)]">
              {t('create.savedDraftTitle')}
            </p>
            <p className="text-[12.5px] text-[var(--ink-secondary)]">
              {t('create.savedDraftDesc')}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              onResumeDraft();
              state.setWizardOpen(true);
            }}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('create.resumeDraft')}
          </Button>
        </div>
      )}

      <SourceTargetBar
        selectedMode={state.selectedMode}
        onSelectMode={(mode) => {
          state.setSelectedMode(mode);
          if (mode === 'scratch') state.setWizardOpen(true);
        }}
        importTargetMode={importTargetMode}
        onImportTargetModeChange={showTargetPicker ? onImportTargetModeChange : undefined}
        hasExistingProfile={hasExistingProfile}
        activePersonName={state.activePersonName}
      />

      {state.selectedMode === 'upload' && (
        <UploadImportCard
          cvInputMode={state.cvInputMode}
          cvText={state.cvText}
          dragActive={state.dragActive}
          cvFile={state.cvFile}
          uploadProgress={state.uploadProgress}
          uploadStageLabel={state.uploadStageLabel}
          cvLoading={state.cvLoading}
          cvError={state.cvError}
          fileInputRef={state.fileInputRef}
          onInputModeChange={(mode) => {
            state.setCvInputMode(mode);
            state.setCvError(null);
          }}
          onCvTextChange={state.setCvText}
          onDragActiveChange={state.setDragActive}
          onDismissError={() => state.setCvError(null)}
          onFileSelected={state.handleFileSelected}
          onUploadFile={() => void state.handleCvUpload()}
          onPasteSubmit={() => void state.handleCvPaste()}
        />
      )}

      {state.selectedMode === 'existing' && (
        <ExistingProfileCard
          loading={state.existingLoading}
          error={state.existingError}
          record={state.existingRecord}
          onRefresh={() => void state.loadExistingProfile()}
          onSwitchToUpload={() => state.setSelectedMode('upload')}
          onOpenScratchWizard={() => {
            state.setSelectedMode('scratch');
            state.setWizardOpen(true);
          }}
          onEditSectionsFirst={(existing) => {
            onProfileChange(existing);
            state.setWizardOpen(true);
          }}
          onUseExisting={onUseExistingProfile}
        />
      )}
    </div>
  );
}
