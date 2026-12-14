import type { CareerProfile, VolunteerItem } from '@/types';
import { Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileEntryHeader, ProfileSectionCard } from './profile-entry-card';
import { createBlankVolunteer } from './section-factories';
import { updateItemById, type PendingRemoveState } from './section-helpers';

export interface VolunteerSectionProps {
  volunteer: VolunteerItem[];
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onRequestRemove: (target: PendingRemoveState<'volunteer' | 'recommendation' | 'additional'>) => void;
}

export function VolunteerSection({
  volunteer,
  onChange,
  onRequestRemove,
}: VolunteerSectionProps) {
  const { t } = useI18n();

  const updateVol = (id: string, patch: Partial<VolunteerItem>) => {
    onChange((prev) => ({
      ...prev,
      volunteer: updateItemById(prev.volunteer, id, patch),
    }));
  };

  const addVolunteer = () => {
    const fresh = createBlankVolunteer();
    onChange((prev) => ({ ...prev, volunteer: [...prev.volunteer, fresh] }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.volunteer')} (${volunteer.length})`}
      description={t('profile.volunteerDesc')}
      addLabel={t('profile.addEntry')}
      onAdd={addVolunteer}
    >
      {volunteer.map((vol) => (
        <div
          key={vol.id}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3"
        >
          <ProfileEntryHeader
            title={`${vol.role || t('profile.defaultVolunteerRole')}${vol.organization ? ` · ${vol.organization}` : ''}`}
            removeAriaLabel={t('profile.removeVolunteerAria')}
            onRemove={() =>
              onRequestRemove({
                type: 'volunteer',
                id: vol.id,
                label:
                  [vol.role, vol.organization].filter(Boolean).join(' · ') ||
                  t('profile.thisVolunteerEntry'),
              })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={t('profile.fieldOrganization')}
              value={vol.organization}
              onChange={(e) => updateVol(vol.id, { organization: e.target.value })}
            />
            <Input
              label={t('profile.fieldRole')}
              value={vol.role}
              onChange={(e) => updateVol(vol.id, { role: e.target.value })}
            />
          </div>
          <Textarea
            label={t('profile.fieldSummary')}
            rows={2}
            value={vol.summary}
            onChange={(e) => updateVol(vol.id, { summary: e.target.value })}
          />
        </div>
      ))}
    </ProfileSectionCard>
  );
}
