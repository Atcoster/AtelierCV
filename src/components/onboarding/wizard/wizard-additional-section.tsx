import { Plus, Trash2 } from 'lucide-react';
import { Button, Card, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AdditionalSection, CareerProfile, VolunteerItem } from '@/types';
import { removeById, updateById } from '../profile-item-helpers';
import { createEmptyAdditionalSection, createEmptyVolunteer } from './wizard-helpers';

export interface WizardAdditionalSectionProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
}

export function WizardAdditionalSection({ profile, onChange }: WizardAdditionalSectionProps) {
  const { t } = useI18n();
  const updateVol = (id: string, patch: Partial<VolunteerItem>) =>
    onChange({ ...profile, volunteer: updateById(profile.volunteer, id, patch) });
  const updateSec = (id: string, patch: Partial<AdditionalSection>) =>
    onChange({
      ...profile,
      additionalSections: updateById(profile.additionalSections, id, patch),
    });

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14px] font-semibold text-[var(--ink-primary)]">
            {t('create.wizardVolunteerCount', { count: profile.volunteer.length })}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({ ...profile, volunteer: [...profile.volunteer, createEmptyVolunteer()] })
            }
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('create.wizardAddVolunteer')}
          </Button>
        </div>
        {profile.volunteer.map((vol) => (
          <Card
            key={vol.id}
            surface="tray"
            padding="sm"
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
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
            <div className="flex items-end gap-2">
              <Input
                label={t('create.wizardYearsLabel')}
                placeholder="2021–2024"
                value={vol.startDate}
                onChange={(e) => updateVol(vol.id, { startDate: e.target.value })}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('profile.removeVolunteerAria')}
                onClick={() =>
                  onChange({ ...profile, volunteer: removeById(profile.volunteer, vol.id) })
                }
              >
                <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14px] font-semibold text-[var(--ink-primary)]">
            {t('create.wizardAdditionalCount', { count: profile.additionalSections.length })}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...profile,
                additionalSections: [
                  ...profile.additionalSections,
                  createEmptyAdditionalSection(t('create.defaultAwardsTitle')),
                ],
              })
            }
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('create.wizardAddSection')}
          </Button>
        </div>
        {profile.additionalSections.map((sec) => (
          <Card key={sec.id} surface="tray" padding="sm" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Input
                label={t('create.wizardSectionHeadingLabel')}
                value={sec.title}
                onChange={(e) => updateSec(sec.id, { title: e.target.value })}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  onChange({
                    ...profile,
                    additionalSections: removeById(profile.additionalSections, sec.id),
                  })
                }
              >
                {t('common.remove')}
              </Button>
            </div>
            {sec.items.map((entry) => (
              <div key={entry.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  label={t('profile.fieldTitle')}
                  placeholder={t('create.wizardAwardTitlePlaceholder')}
                  value={entry.title}
                  onChange={(e) =>
                    updateSec(sec.id, {
                      items: updateById(sec.items, entry.id, { title: e.target.value }),
                    })
                  }
                />
                <Input
                  label={t('create.wizardYearDetailLabel')}
                  placeholder={t('create.wizardYearDetailPlaceholder')}
                  value={entry.subtitle}
                  onChange={(e) =>
                    updateSec(sec.id, {
                      items: updateById(sec.items, entry.id, { subtitle: e.target.value }),
                    })
                  }
                />
              </div>
            ))}
          </Card>
        ))}
      </div>
    </div>
  );
}
