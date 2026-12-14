import * as React from 'react';
import { ConfirmDialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { AdditionalSectionsEditor } from './additional-sections-editor';
import { RecommendationsSection } from './recommendations-section';
import {
  removeItemById,
  type PendingRemoveState,
  type SectionEditorProps,
} from './section-helpers';
import { VolunteerSection } from './volunteer-section';

type CommunityRemoveKind = 'volunteer' | 'recommendation' | 'additional';

export function CommunityAndAdditionalSection({ profile, onChange }: SectionEditorProps) {
  const { t } = useI18n();
  const [pendingRemove, setPendingRemove] =
    React.useState<PendingRemoveState<CommunityRemoveKind> | null>(null);

  const confirmTitle =
    pendingRemove?.type === 'volunteer'
      ? t('profile.confirmRemoveVolunteerTitle')
      : pendingRemove?.type === 'recommendation'
        ? t('profile.confirmRemoveRecommendationTitle')
        : t('profile.confirmRemoveAdditionalTitle');

  return (
    <div className="space-y-5">
      <VolunteerSection
        volunteer={profile.volunteer}
        onChange={onChange}
        onRequestRemove={setPendingRemove}
      />
      <RecommendationsSection
        recommendations={profile.recommendations}
        onChange={onChange}
        onRequestRemove={setPendingRemove}
      />
      <AdditionalSectionsEditor
        additionalSections={profile.additionalSections}
        onChange={onChange}
        onRequestRemove={setPendingRemove}
      />

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (!pendingRemove) return;
          if (pendingRemove.type === 'volunteer') {
            onChange((prev) => ({
              ...prev,
              volunteer: removeItemById(prev.volunteer, pendingRemove.id),
            }));
          } else if (pendingRemove.type === 'recommendation') {
            onChange((prev) => ({
              ...prev,
              recommendations: removeItemById(prev.recommendations, pendingRemove.id),
            }));
          } else {
            onChange((prev) => ({
              ...prev,
              additionalSections: removeItemById(prev.additionalSections, pendingRemove.id),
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
