import { Plus } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { RecommendationItem, VolunteerItem } from '@/types';
import { createClientId } from '../types/sections';
import { removeById, updateById } from './list-helpers';
import { ListItemCardHeader } from './shared-parts';
import type { SectionBodyProps } from './types';

export function VolunteerRecommendationsSection({
  profile,
  onProfileChange,
}: SectionBodyProps) {
  const { t } = useI18n();

  const patchVolunteer = (id: string, patch: Partial<VolunteerItem>) => {
    onProfileChange({
      ...profile,
      volunteer: updateById(profile.volunteer, id, patch),
    });
  };

  const patchRecommendation = (id: string, patch: Partial<RecommendationItem>) => {
    onProfileChange({
      ...profile,
      recommendations: updateById(profile.recommendations, id, patch),
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-semibold">
            {t('editor.volunteerRolesHeading')}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onProfileChange({
                ...profile,
                volunteer: [
                  ...profile.volunteer,
                  {
                    id: createClientId(),
                    organization: '',
                    role: '',
                    cause: '',
                    startDate: '',
                    endDate: '',
                    summary: '',
                    highlights: [],
                    sourceRefs: [{ sourceType: 'manual' }],
                  },
                ],
              })
            }
            leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('common.add')}
          </Button>
        </div>
        {profile.volunteer.map((vol) => (
          <div
            key={vol.id}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-2"
          >
            <ListItemCardHeader
              titleNode={
                <Input
                  label={t('editor.fieldOrganization')}
                  value={vol.organization}
                  onChange={(e) => patchVolunteer(vol.id, { organization: e.target.value })}
                />
              }
              onRemove={() =>
                onProfileChange({
                  ...profile,
                  volunteer: removeById(profile.volunteer, vol.id),
                })
              }
              removeLabel={t('editor.removeVolunteer')}
            />
            <Input
              label={t('editor.fieldRole')}
              value={vol.role}
              onChange={(e) => patchVolunteer(vol.id, { role: e.target.value })}
            />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-semibold">
            {t('profile.recommendations')}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onProfileChange({
                ...profile,
                recommendations: [
                  ...profile.recommendations,
                  {
                    id: createClientId(),
                    authorName: '',
                    authorTitle: '',
                    authorCompany: '',
                    relationship: '',
                    quote: '',
                    date: '',
                    sourceRefs: [{ sourceType: 'manual' }],
                  },
                ],
              })
            }
            leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('common.add')}
          </Button>
        </div>
        {profile.recommendations.map((rec) => (
          <div
            key={rec.id}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-2"
          >
            <ListItemCardHeader
              titleNode={
                <Input
                  label={t('editor.fieldAuthor')}
                  value={rec.authorName}
                  onChange={(e) => patchRecommendation(rec.id, { authorName: e.target.value })}
                />
              }
              onRemove={() =>
                onProfileChange({
                  ...profile,
                  recommendations: removeById(profile.recommendations, rec.id),
                })
              }
              removeLabel={t('editor.removeRecommendation')}
            />
            <Textarea
              label={t('editor.fieldQuote')}
              rows={2}
              value={rec.quote}
              onChange={(e) => patchRecommendation(rec.id, { quote: e.target.value })}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
