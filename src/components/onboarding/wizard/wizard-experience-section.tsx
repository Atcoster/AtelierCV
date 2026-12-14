import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Switch, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, WorkExperienceItem } from '@/types';
import { removeById, updateById } from '../profile-item-helpers';
import { createEmptyWorkExperience } from './wizard-helpers';

export interface WizardSectionProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
}

export function WizardWorkExperienceSection({ profile, onChange }: WizardSectionProps) {
  const { t } = useI18n();

  const addExperience = () => {
    onChange({
      ...profile,
      workExperience: [...profile.workExperience, createEmptyWorkExperience()],
    });
  };

  const updateExperience = (id: string, patch: Partial<WorkExperienceItem>) => {
    onChange({
      ...profile,
      workExperience: updateById(profile.workExperience, id, patch),
    });
  };

  const removeExperience = (id: string) => {
    onChange({
      ...profile,
      workExperience: removeById(profile.workExperience, id),
    });
  };

  return (
    <div className="space-y-4">
      {profile.workExperience.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-tray)] p-6 text-center">
          <p className="text-[14px] text-[var(--ink-secondary)]">
            {t('create.wizardNoRolesYet')}
          </p>
          <Button
            className="mt-3"
            variant="secondary"
            onClick={addExperience}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('create.wizardAddWorkExp')}
          </Button>
        </div>
      ) : (
        profile.workExperience.map((item, idx) => (
          <Card key={item.id} surface="tray" padding="md" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="neutral">{t('create.wizardRoleNumber', { n: idx + 1 })}</Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeExperience(item.id)}
                aria-label={t('create.wizardRemoveRoleAria', { n: idx + 1 })}
                leftIcon={
                  <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
                }
              >
                {t('common.remove')}
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label={t('create.wizardJobTitleLabel')}
                placeholder={t('create.wizardJobTitlePlaceholder')}
                value={item.role}
                onChange={(e) => updateExperience(item.id, { role: e.target.value })}
              />
              <Input
                label={t('profile.fieldCompany')}
                placeholder={t('create.wizardCompanyPlaceholder')}
                value={item.company}
                onChange={(e) => updateExperience(item.id, { company: e.target.value })}
              />
              <Input
                label={t('profile.fieldStartDate')}
                placeholder="2022-03"
                value={item.startDate}
                onChange={(e) => updateExperience(item.id, { startDate: e.target.value })}
              />
              <Input
                label={t('profile.fieldEndDate')}
                placeholder={item.isCurrent ? t('common.present') : '2025-01'}
                disabled={item.isCurrent}
                value={item.isCurrent ? t('common.present') : item.endDate}
                onChange={(e) => updateExperience(item.id, { endDate: e.target.value })}
              />
            </div>
            <Switch
              checked={item.isCurrent}
              onCheckedChange={(checked) =>
                updateExperience(item.id, {
                  isCurrent: checked,
                  endDate: checked ? 'Present' : '',
                })
              }
              label={t('create.wizardCurrentRoleLabel')}
            />
            <Textarea
              label={t('create.wizardHighlightsLabel')}
              rows={3}
              placeholder={t('create.wizardHighlightsPlaceholder')}
              value={item.highlights.join('\n')}
              onChange={(e) =>
                updateExperience(item.id, {
                  highlights: e.target.value.split('\n'),
                })
              }
            />
          </Card>
        ))
      )}
      {profile.workExperience.length > 0 && (
        <Button
          variant="outline"
          onClick={addExperience}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          {t('create.wizardAddAnotherRole')}
        </Button>
      )}
    </div>
  );
}
