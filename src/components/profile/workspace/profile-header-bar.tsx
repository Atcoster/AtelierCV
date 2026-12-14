import {
  Download,
  Pencil,
  Save,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { ActionMenu, Badge, Button } from '@/components/ui';
import { LOCALE_META, useI18n } from '@/lib/i18n';
import type { ProfileSaveStatus } from './profile-api-actions';

export interface ProfileHeaderBarProps {
  saveStatus: ProfileSaveStatus;
  updatedAt: string | null;
  managerBusy: boolean;
  profileId: string | null;
  isLastProfile: boolean;
  onOpenImport: () => void;
  onSaveNow: () => void;
  onExportJson: () => void;
  onOpenNewPerson: () => void;
  onOpenRenamePerson: () => void;
  onOpenDeletePerson: () => void;
}

export function ProfileHeaderBar({
  saveStatus,
  updatedAt,
  managerBusy,
  profileId,
  isLastProfile,
  onOpenImport,
  onSaveNow,
  onExportJson,
  onOpenNewPerson,
  onOpenRenamePerson,
  onOpenDeletePerson,
}: ProfileHeaderBarProps) {
  const { t, locale } = useI18n();

  const formattedUpdatedAt = (() => {
    if (!updatedAt) return '—';
    const date = new Date(updatedAt);
    if (Number.isNaN(date.getTime())) return updatedAt;
    return new Intl.DateTimeFormat(LOCALE_META[locale].bcp47, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  })();

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {t('profile.title')}
          </h1>
          <Badge
            tone={
              saveStatus === 'saved'
                ? 'success'
                : saveStatus === 'error'
                  ? 'danger'
                  : saveStatus === 'saving'
                    ? 'info'
                    : 'warning'
            }
          >
            {saveStatus === 'saved'
              ? t('common.saved')
              : saveStatus === 'saving'
                ? t('common.saving')
                : saveStatus === 'error'
                  ? t('profile.saveFailed')
                  : t('profile.unsavedChanges')}
          </Badge>
        </div>
        <p className="mt-0.5 text-[12.5px] text-[var(--ink-secondary)]">
          {t('profile.subtitle')} {t('profile.lastSynced')}:{' '}
          <span className="tabular-nums">{formattedUpdatedAt}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenImport}
          leftIcon={<Upload className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('profile.importButton')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          loading={saveStatus === 'saving'}
          onClick={onSaveNow}
          leftIcon={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('profile.saveChanges')}
        </Button>
        <ActionMenu
          size="sm"
          items={[
            {
              id: 'export-json',
              label: t('profile.exportJson'),
              icon: <Download className="h-3.5 w-3.5" aria-hidden="true" />,
              onSelect: onExportJson,
            },
            {
              id: 'new-person',
              label: t('common.newPersonBtn'),
              icon: <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />,
              disabled: managerBusy,
              onSelect: onOpenNewPerson,
            },
            {
              id: 'rename-person',
              label: t('common.renameProfileBtn'),
              icon: <Pencil className="h-3.5 w-3.5" aria-hidden="true" />,
              disabled: managerBusy || !profileId,
              onSelect: onOpenRenamePerson,
            },
            {
              id: 'delete-person',
              label: isLastProfile ? t('common.clearProfileBtn') : t('common.deleteProfileBtn'),
              icon: <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />,
              dividerBefore: true,
              destructive: true,
              disabled: managerBusy || !profileId,
              onSelect: onOpenDeletePerson,
            },
          ]}
        />
      </div>
    </div>
  );
}
