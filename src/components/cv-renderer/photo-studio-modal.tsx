import { ShieldCheck } from 'lucide-react';
import type { CVPhotoSettings, ProfilePhotoConfig } from '@/types';
import { Button, ConfirmDialog, Dialog, ErrorBanner } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { CropPreviewStage } from './photo-studio/crop-preview-stage';
import { FramingControls } from './photo-studio/framing-controls';
import { usePhotoStudio } from './photo-studio/use-photo-studio';

export interface PhotoStudioModalProps {
  open: boolean;
  onClose: () => void;
  photoConfig: ProfilePhotoConfig;
  photoSettings?: CVPhotoSettings;
  onSave: (result: {
    photoConfig: ProfilePhotoConfig;
    photoSettings?: CVPhotoSettings;
  }) => void;
}

/** Modal dialog for uploading, cropping, framing, and styling profile/CV portraits. */
export function PhotoStudioModal({
  open,
  onClose,
  photoConfig,
  photoSettings,
  onSave,
}: PhotoStudioModalProps) {
  const { t } = useI18n();
  const {
    fileInputRef,
    draftConfig,
    draftSettings,
    setDraftSettings,
    uploading,
    removing,
    confirmRemoveOpen,
    setConfirmRemoveOpen,
    error,
    setError,
    handleFileSelected,
    handleConfirmRemove,
    buildSavedResult,
  } = usePhotoStudio({ open, photoConfig, photoSettings });

  const handleSave = () => {
    onSave(buildSavedResult());
    onClose();
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title={t('photoStudio.title')}
        description={t('photoStudio.description')}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={handleSave}>
              {t('photoStudio.applyPortrait')}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3.5 py-2.5 text-[12.5px] text-[var(--ink-secondary)]">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-[var(--accent-fg)] mt-0.5"
              aria-hidden="true"
            />
            <span>{t('photoStudio.privacyNotice')}</span>
          </div>

          {error && (
            <ErrorBanner
              message={error}
              onRetry={() => setError(null)}
              retryLabel={t('photoStudio.dismiss')}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6 items-start">
            <CropPreviewStage
              draftConfig={draftConfig}
              draftSettings={draftSettings}
              fileInputRef={fileInputRef}
              uploading={uploading}
              onFileSelected={handleFileSelected}
              onRequestRemove={() => setConfirmRemoveOpen(true)}
            />
            <FramingControls
              showVisibilityToggle={Boolean(photoSettings)}
              draftSettings={draftSettings}
              setDraftSettings={setDraftSettings}
            />
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={confirmRemoveOpen}
        onClose={() => setConfirmRemoveOpen(false)}
        onConfirm={handleConfirmRemove}
        title={t('photoStudio.confirmRemoveTitle')}
        description={t('photoStudio.confirmRemoveDesc')}
        confirmLabel={t('photoStudio.confirmRemoveBtn')}
        cancelLabel={t('common.cancel')}
        loading={removing}
      />
    </>
  );
}
