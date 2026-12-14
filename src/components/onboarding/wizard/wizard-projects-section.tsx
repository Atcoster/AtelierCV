import { Plus } from 'lucide-react';
import { Button, Card, Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, ProjectItem } from '@/types';
import { removeById, updateById } from '../profile-item-helpers';
import { createEmptyProject } from './wizard-helpers';

export interface WizardProjectsSectionProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
}

export function WizardProjectsSection({ profile, onChange }: WizardProjectsSectionProps) {
  const { t } = useI18n();
  const updateProj = (id: string, patch: Partial<ProjectItem>) =>
    onChange({ ...profile, projects: updateById(profile.projects, id, patch) });

  return (
    <div className="space-y-4">
      {profile.projects.map((proj) => (
        <Card key={proj.id} surface="tray" padding="md" className="space-y-3">
          <div className="flex flex-wrap sm:flex-nowrap items-end justify-between gap-2">
            <div className="min-w-0 flex-1">
              <Input
                label={t('profile.fieldProjectName')}
                placeholder={t('create.wizardProjectNamePlaceholder')}
                value={proj.name}
                onChange={(e) => updateProj(proj.id, { name: e.target.value })}
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                onChange({ ...profile, projects: removeById(profile.projects, proj.id) })
              }
            >
              {t('common.remove')}
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={t('profile.fieldRole')}
              placeholder={t('create.wizardProjectRolePlaceholder')}
              value={proj.role}
              onChange={(e) => updateProj(proj.id, { role: e.target.value })}
            />
            <Input
              label={t('profile.fieldUrl')}
              placeholder="https://github.com/..."
              value={proj.url}
              onChange={(e) => updateProj(proj.id, { url: e.target.value })}
            />
          </div>
          <Textarea
            label={t('profile.fieldSummary')}
            rows={2}
            placeholder={t('create.wizardProjectSummaryPlaceholder')}
            value={proj.summary}
            onChange={(e) => updateProj(proj.id, { summary: e.target.value })}
          />
        </Card>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          onChange({ ...profile, projects: [...profile.projects, createEmptyProject()] })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('create.addProject')}
      </Button>
    </div>
  );
}
