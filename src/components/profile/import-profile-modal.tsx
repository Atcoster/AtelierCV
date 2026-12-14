import type { CareerProfile, ProfileSummary } from '@/types';
import { Button, Dialog, ErrorBanner } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ImportReconciliationPanel } from './import-reconciliation-panel';
import type { ImportReconciliationDecision } from './import-reconciliation-state';
import type { ImportPreviewState } from './import/import-modal-helpers';
import { ImportUploadDropzone } from './import/import-upload-dropzone';
import { useImportProfileModal } from './import/use-import-profile-modal';

export interface ImportProfileModalProps {
  open: boolean;
  initialMode?: 'cv' | 'linkedin';
  incomingPreview?: ImportPreviewState | null;
  currentProfile: CareerProfile | null;
  savedProfiles: ProfileSummary[];
  activeProfileId: string | null;
  onClose: () => void;
  onApplyImportedProfile: (decision: ImportReconciliationDecision) => Promise<void>;
}

export function ImportProfileModal({
  open,
  incomingPreview,
  currentProfile,
  savedProfiles,
  activeProfileId,
  onClose,
  onApplyImportedProfile,
}: ImportProfileModalProps) {
  const { t } = useI18n();
  const modal = useImportProfileModal({
    open,
    incomingPreview,
    currentProfile,
    savedProfiles,
    activeProfileId,
    onClose,
    onApplyImportedProfile,
  });

  return (
    <Dialog
      open={open}
      onClose={() => !modal.importing && !modal.applying && onClose()}
      title={modal.preview ? t('profile.reconcileDialogTitle') : t('profile.importButton')}
      description={
        modal.preview ? t('profile.reconcileDialogDesc') : t('create.importExistingCvDesc')
      }
      size={modal.preview ? 'xl' : 'lg'}
      closeDisabled={modal.importing || modal.applying}
      footer={
        modal.preview ? (
          <>
            <Button variant="outline" disabled={modal.applying} onClick={modal.resetPreview}>
              {t('common.back')}
            </Button>
            <Button
              variant="primary"
              loading={modal.applying}
              disabled={!modal.reconcileState.canApply || modal.applying}
              onClick={() => void modal.handleConfirmApply()}
            >
              {modal.reconcileState.confirmButtonLabel}
            </Button>
          </>
        ) : (
          <Button variant="outline" disabled={modal.importing} onClick={onClose}>
            {t('common.cancel')}
          </Button>
        )
      }
    >
      {modal.preview ? (
        <div className="space-y-4">
          {modal.importError && <ErrorBanner message={modal.importError} />}
          <ImportReconciliationPanel
            state={modal.reconcileState}
            activeName={modal.activePersonName}
            incomingProfile={modal.preview.profile}
            extractionMode={modal.preview.extractionMode}
            warnings={modal.preview.warnings}
            diagnostics={modal.preview.diagnostics}
            isLikelyScanned={modal.preview.isLikelyScanned}
          />
        </div>
      ) : (
        <ImportUploadDropzone
          cvSubMode={modal.cvSubMode}
          cvFile={modal.cvFile}
          cvText={modal.cvText}
          cvDragActive={modal.cvDragActive}
          importing={modal.importing}
          importError={modal.importError}
          onChangeSubMode={modal.setCvSubMode}
          onChangeDragActive={modal.setCvDragActive}
          onSelectFile={modal.setCvFile}
          onChangeText={modal.setCvText}
          onError={modal.setImportError}
          onSubmit={(file) => void modal.handleImportCv(file)}
        />
      )}
    </Dialog>
  );
}
