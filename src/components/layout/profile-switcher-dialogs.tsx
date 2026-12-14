import type { ProfileSummary } from '@/types';
import { useI18n } from '@/lib/i18n';
import { Button, ConfirmDialog, Dialog, Input } from '@/components/ui';

export interface ProfileSwitcherDialogsProps {
  newOpen: boolean;
  newName: string;
  creating: boolean;
  createError: string | null;
  onNewNameChange: (value: string) => void;
  onCloseNew: () => void;
  onCreate: (goToImport: boolean) => void | Promise<void>;
  deleteTarget: ProfileSummary | null;
  isLastProfile: boolean;
  deleting: boolean;
  getProfileDisplayName: (profile: ProfileSummary | null) => string;
  onCloseDelete: () => void;
  onConfirmDelete: () => void | Promise<void>;
}

export function ProfileSwitcherDialogs({
  newOpen,
  newName,
  creating,
  createError,
  onNewNameChange,
  onCloseNew,
  onCreate,
  deleteTarget,
  isLastProfile,
  deleting,
  getProfileDisplayName,
  onCloseDelete,
  onConfirmDelete,
}: ProfileSwitcherDialogsProps) {
  const { t } = useI18n();
  const targetName = getProfileDisplayName(deleteTarget);

  return (
    <>
      <Dialog
        open={newOpen}
        onClose={() => !creating && onCloseNew()}
        title={t('common.newPersonDialogTitle')}
        description={t('common.newPersonDialogDesc')}
        size="sm"
        closeDisabled={creating}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              loading={creating}
              onClick={() => void onCreate(false)}
            >
              {t('common.newPersonCreateBlank')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={creating}
              onClick={() => void onCreate(true)}
            >
              {t('common.newPersonCreateImport')}
            </Button>
          </>
        }
      >
        <Input
          label={t('common.newPersonNameLabel')}
          placeholder={t('common.newPersonNamePlaceholder')}
          value={newName}
          onChange={(e) => onNewNameChange(e.target.value)}
          error={createError ?? undefined}
          autoFocus
        />
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && onCloseDelete()}
        onConfirm={onConfirmDelete}
        title={
          isLastProfile
            ? t('common.clearProfileConfirmTitle', { name: targetName })
            : t('common.deleteProfileConfirmTitle', { name: targetName })
        }
        description={
          isLastProfile
            ? t('common.clearProfileConfirmDesc')
            : t('common.deleteProfileConfirmDesc')
        }
        confirmLabel={
          isLastProfile ? t('common.clearProfileBtn') : t('common.deleteProfileBtn')
        }
        cancelLabel={t('common.cancel')}
        destructive
        loading={deleting}
      />
    </>
  );
}
