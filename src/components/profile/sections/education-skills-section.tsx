import * as React from 'react';
import { ConfirmDialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { EducationSection } from './education-section';
import {
  removeItemById,
  type PendingRemoveState,
  type SectionEditorProps,
} from './section-helpers';
import { SkillsSection } from './skills-section';

export function EducationAndSkillsSection({ profile, onChange }: SectionEditorProps) {
  const { t } = useI18n();
  const [pendingRemove, setPendingRemove] = React.useState<
    PendingRemoveState<'education' | 'skill'> | null
  >(null);

  return (
    <div className="space-y-5">
      <EducationSection
        education={profile.education}
        onChange={onChange}
        onRequestRemove={setPendingRemove}
      />
      <SkillsSection
        skills={profile.skills}
        onChange={onChange}
        onRequestRemove={setPendingRemove}
      />

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (!pendingRemove) return;
          if (pendingRemove.type === 'education') {
            onChange((prev) => ({
              ...prev,
              education: removeItemById(prev.education, pendingRemove.id),
            }));
          } else {
            onChange((prev) => ({
              ...prev,
              skills: removeItemById(prev.skills, pendingRemove.id),
            }));
          }
          setPendingRemove(null);
        }}
        title={
          pendingRemove?.type === 'education'
            ? t('profile.confirmRemoveEducationTitle')
            : t('profile.confirmRemoveSkillTitle')
        }
        description={
          pendingRemove
            ? t('profile.confirmRemoveProfileItemDesc', { label: pendingRemove.label })
            : ''
        }
        confirmLabel={t('common.remove')}
      />
    </div>
  );
}
