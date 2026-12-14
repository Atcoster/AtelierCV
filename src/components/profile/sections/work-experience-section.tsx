import * as React from 'react';
import type { WorkExperienceItem } from '@/types';
import { ConfirmDialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileSectionCard } from './profile-entry-card';
import { createBlankWorkExperience } from './section-factories';
import {
  moveListItem,
  removeItemById,
  updateItemById,
  type SectionEditorProps,
} from './section-helpers';
import { WorkExperienceCard } from './work-experience-card';

export function WorkExperienceSection({ profile, onChange }: SectionEditorProps) {
  const { t } = useI18n();
  const items = profile.workExperience;
  const [pendingRemoveRole, setPendingRemoveRole] = React.useState<{
    id: string;
    label: string;
  } | null>(null);

  const updateItem = (id: string, patch: Partial<WorkExperienceItem>) => {
    onChange((prev) => ({
      ...prev,
      workExperience: updateItemById(prev.workExperience, id, patch),
    }));
  };

  const addRole = () => {
    const fresh = createBlankWorkExperience();
    onChange((prev) => ({ ...prev, workExperience: [fresh, ...prev.workExperience] }));
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    onChange((prev) => ({
      ...prev,
      workExperience: moveListItem(prev.workExperience, index, delta),
    }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.workExperience')} (${items.length})`}
      description={t('profile.workExpDesc')}
      addLabel={t('profile.addEntry')}
      addButtonVariant="primary"
      onAdd={addRole}
    >
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-tray)] p-6 text-center text-[13.5px] text-[var(--ink-secondary)]">
          {t('profile.noWorkExpYet')}
        </p>
      ) : (
        <div className="space-y-4">
          {items.map((item, idx) => (
            <WorkExperienceCard
              key={item.id}
              item={item}
              index={idx}
              totalCount={items.length}
              onUpdate={updateItem}
              onMove={moveItem}
              onRequestRemove={setPendingRemoveRole}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingRemoveRole)}
        onClose={() => setPendingRemoveRole(null)}
        onConfirm={() => {
          if (!pendingRemoveRole) return;
          onChange((prev) => ({
            ...prev,
            workExperience: removeItemById(prev.workExperience, pendingRemoveRole.id),
          }));
          setPendingRemoveRole(null);
        }}
        title={t('profile.confirmRemoveRoleTitle')}
        description={
          pendingRemoveRole
            ? t('profile.confirmRemoveRoleDesc', { label: pendingRemoveRole.label })
            : ''
        }
        confirmLabel={t('profile.confirmRemoveRoleBtn')}
      />
    </ProfileSectionCard>
  );
}
