import { Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, VolunteerItem } from '@/types';
import { removeById, updateById } from '../profile-item-helpers';

export interface ReviewAdditionalCardProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
  registerSectionRef: (key: string, el: HTMLDivElement | null) => void;
}

export function ReviewAdditionalCard({
  profile,
  onChange,
  registerSectionRef,
}: ReviewAdditionalCardProps) {
  const { t } = useI18n();
  const interests = profile.interests ?? [];

  if (
    profile.volunteer.length === 0 &&
    profile.additionalSections.length === 0 &&
    interests.length === 0
  ) {
    return null;
  }

  const updateVolunteer = (id: string, patch: Partial<VolunteerItem>) =>
    onChange({ ...profile, volunteer: updateById(profile.volunteer, id, patch) });

  return (
    <div ref={(el) => registerSectionRef('additional', el)}>
      <Card surface="tile" padding="md" className="space-y-4">
        <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
          {t('create.volunteerAwardsInterestsTitle')}
        </h4>

        {profile.volunteer.length > 0 && (
          <div className="space-y-2">
            <p className="text-[12.5px] font-semibold text-[var(--ink-secondary)]">
              {t('create.volunteeringCount', { count: profile.volunteer.length })}
            </p>
            {profile.volunteer.map((vol) => (
              <div
                key={vol.id}
                className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3"
              >
                <Input
                  label={t('profile.fieldRole')}
                  value={vol.role}
                  onChange={(e) => updateVolunteer(vol.id, { role: e.target.value })}
                />
                <Input
                  label={t('profile.fieldOrganization')}
                  value={vol.organization}
                  onChange={(e) => updateVolunteer(vol.id, { organization: e.target.value })}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('create.removeVolunteerAria', {
                    name: vol.role || t('profile.defaultVolunteerRole'),
                  })}
                  onClick={() =>
                    onChange({ ...profile, volunteer: removeById(profile.volunteer, vol.id) })
                  }
                >
                  <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {profile.additionalSections.length > 0 && (
          <div className="space-y-2">
            <p className="text-[12.5px] font-semibold text-[var(--ink-secondary)]">
              {t('create.publicationsAwardsTalks')}
            </p>
            <div className="space-y-2">
              {profile.additionalSections.map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                      {sec.title}
                    </span>
                    <Badge tone="neutral" className="tabular-nums">
                      {sec.items.length}
                    </Badge>
                  </div>
                  <ul className="list-disc pl-4 text-[12.5px] text-[var(--ink-secondary)] space-y-0.5">
                    {sec.items.map((item) => (
                      <li key={item.id}>{item.title}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {interests.length > 0 && (
          <div className="space-y-2">
            <p className="text-[12.5px] font-semibold text-[var(--ink-secondary)]">
              {t('create.interestsCount', { count: interests.length })}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {interests.map((item) => (
                <Badge key={item.id} tone="neutral">
                  {item.label}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
