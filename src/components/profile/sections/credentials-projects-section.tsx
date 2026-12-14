import * as React from 'react';
import { ConfirmDialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { CertificationsSection } from './certifications-section';
import { LanguagesSection } from './languages-section';
import { ProjectsSection } from './projects-section';
import {
  removeItemById,
  type PendingRemoveState,
  type SectionEditorProps,
} from './section-helpers';

type CredentialRemoveKind = 'certification' | 'language' | 'project';

export function CredentialsAndProjectsSection({ profile, onChange }: SectionEditorProps) {
  const { t } = useI18n();
  const [pendingRemove, setPendingRemove] =
    React.useState<PendingRemoveState<CredentialRemoveKind> | null>(null);

  const confirmTitle =
    pendingRemove?.type === 'certification'
      ? t('profile.confirmRemoveCertificationTitle')
      : pendingRemove?.type === 'language'
        ? t('profile.confirmRemoveLanguageTitle')
        : t('profile.confirmRemoveProjectTitle');

  return (
    <div className="space-y-5">
      <CertificationsSection
        certifications={profile.certifications}
        onChange={onChange}
        onRequestRemove={setPendingRemove}
      />
      <LanguagesSection
        languages={profile.languages}
        onChange={onChange}
        onRequestRemove={setPendingRemove}
      />
      <ProjectsSection
        projects={profile.projects}
        onChange={onChange}
        onRequestRemove={setPendingRemove}
      />

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (!pendingRemove) return;
          if (pendingRemove.type === 'certification') {
            onChange((prev) => ({
              ...prev,
              certifications: removeItemById(prev.certifications, pendingRemove.id),
            }));
          } else if (pendingRemove.type === 'language') {
            onChange((prev) => ({
              ...prev,
              languages: removeItemById(prev.languages, pendingRemove.id),
            }));
          } else {
            onChange((prev) => ({
              ...prev,
              projects: removeItemById(prev.projects, pendingRemove.id),
            }));
          }
          setPendingRemove(null);
        }}
        title={confirmTitle}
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
