import type { CareerProfile } from '@/types';
import { Button, ConfirmDialog, Dialog, Input } from '@/components/ui';
import { PhotoStudioModal } from '@/components/cv-renderer';
import { useI18n } from '@/lib/i18n';

type ProfilePhotoConfig = CareerProfile['personalDetails']['photoConfig'];

export interface ProfilePersonDialogsProps {
  managerBusy: boolean;
  isLastProfile: boolean;
  activePersonName: string;
  newPersonOpen: boolean;
  newPersonName: string;
  newPersonError: string | null;
  onCloseNewPerson: () => void;
  onChangeNewPersonName: (value: string) => void;
  onConfirmNewPerson: () => void;
  renameOpen: boolean;
  renameValue: string;
  renameError: string | null;
  onCloseRename: () => void;
  onChangeRenameValue: (value: string) => void;
  onConfirmRename: () => void;
  deleteProfileOpen: boolean;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  photoModalOpen: boolean;
  photoConfig: ProfilePhotoConfig;
  onClosePhotoModal: () => void;
  onSavePhotoConfig: (photoConfig: ProfilePhotoConfig) => void;
}

export function ProfilePersonDialogs({
  managerBusy,
  isLastProfile,
  activePersonName,
  newPersonOpen,
  newPersonName,
  newPersonError,
  onCloseNewPerson,
  onChangeNewPersonName,
  onConfirmNewPerson,
  renameOpen,
  renameValue,
  renameError,
  onCloseRename,
  onChangeRenameValue,
  onConfirmRename,
  deleteProfileOpen,
  onCloseDelete,
  onConfirmDelete,
  photoModalOpen,
  photoConfig,
  onClosePhotoModal,
  onSavePhotoConfig,
}: ProfilePersonDialogsProps) {
  const { t } = useI18n();

  return (
    <>
      <Dialog
        open={newPersonOpen}
        onClose={() => !managerBusy && onCloseNewPerson()}
        title={t('common.newPersonDialogTitle')}
        description={t('common.newPersonDialogDesc')}
        size="sm"
        closeDisabled={managerBusy}
        footer={
          <>
            <Button variant="outline" size="sm" disabled={managerBusy} onClick={onCloseNewPerson}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" size="sm" loading={managerBusy} onClick={onConfirmNewPerson}>
              {t('common.newPersonCreateBlank')}
            </Button>
          </>
        }
      >
        <Input
          label={t('common.newPersonNameLabel')}
          placeholder={t('common.newPersonNamePlaceholder')}
          value={newPersonName}
          onChange={(e) => onChangeNewPersonName(e.target.value)}
          error={newPersonError ?? undefined}
          autoFocus
        />
      </Dialog>

      <Dialog
        open={renameOpen}
        onClose={() => !managerBusy && onCloseRename()}
        title={t('common.renameProfileBtn')}
        size="sm"
        closeDisabled={managerBusy}
        footer={
          <>
            <Button variant="outline" size="sm" disabled={managerBusy} onClick={onCloseRename}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" size="sm" loading={managerBusy} onClick={onConfirmRename}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <Input
          label={t('common.newPersonNameLabel')}
          placeholder={t('common.newPersonNamePlaceholder')}
          value={renameValue}
          onChange={(e) => onChangeRenameValue(e.target.value)}
          error={renameError ?? undefined}
          autoFocus
        />
      </Dialog>

      <ConfirmDialog
        open={deleteProfileOpen}
        onClose={() => !managerBusy && onCloseDelete()}
        onConfirm={onConfirmDelete}
        title={
          isLastProfile
            ? t('common.clearProfileConfirmTitle', { name: activePersonName })
            : t('common.deleteProfileConfirmTitle', { name: activePersonName })
        }
        description={
          isLastProfile ? t('common.clearProfileConfirmDesc') : t('common.deleteProfileConfirmDesc')
        }
        confirmLabel={
          isLastProfile ? t('common.clearProfileBtn') : t('common.deleteProfileBtn')
        }
        cancelLabel={t('common.cancel')}
        destructive
        loading={managerBusy}
      />

      <PhotoStudioModal
        open={photoModalOpen}
        onClose={onClosePhotoModal}
        photoConfig={photoConfig}
        onSave={({ photoConfig: nextConfig }) => {
          onSavePhotoConfig(nextConfig);
          onClosePhotoModal();
        }}
      />
    </>
  );
}
