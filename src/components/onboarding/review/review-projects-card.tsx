import { Plus, Trash2 } from 'lucide-react';
import { Button, Card, Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, ProjectItem } from '@/types';
import { createEmptyProject, removeById, updateById } from '../profile-item-helpers';

export interface ReviewSectionCardProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
  registerSectionRef: (key: string, el: HTMLDivElement | null) => void;
}

export function ReviewProjectsCard({
  profile,
  onChange,
  registerSectionRef,
}: ReviewSectionCardProps) {
  const { t } = useI18n();
  const updateProject = (id: string, patch: Partial<ProjectItem>) =>
    onChange({ ...profile, projects: updateById(profile.projects, id, patch) });

  return (
    <div ref={(el) => registerSectionRef('projects', el)}>
      <Card surface="tile" padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('profile.projects')} ({profile.projects.length})
          </h4>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({ ...profile, projects: [...profile.projects, createEmptyProject()] })
            }
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('create.addProject')}
          </Button>
        </div>
        {profile.projects.length === 0 ? (
          <p className="text-[13px] text-[var(--ink-muted)]">
            {t('create.noProjectsExtracted')}
          </p>
        ) : (
          <div className="space-y-3">
            {profile.projects.map((proj) => (
              <div
                key={proj.id}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                    {proj.name || t('create.untitledProject')}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('create.removeProjectAria', {
                      name: proj.name || t('create.untitledProject'),
                    })}
                    onClick={() =>
                      onChange({ ...profile, projects: removeById(profile.projects, proj.id) })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
                  </Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <Input
                    label={t('profile.fieldProjectName')}
                    value={proj.name}
                    onChange={(e) => updateProject(proj.id, { name: e.target.value })}
                  />
                  <Input
                    label={t('profile.fieldRole')}
                    value={proj.role}
                    onChange={(e) => updateProject(proj.id, { role: e.target.value })}
                  />
                  <Input
                    label={t('profile.fieldUrl')}
                    value={proj.url}
                    onChange={(e) => updateProject(proj.id, { url: e.target.value })}
                  />
                </div>
                <Textarea
                  label={t('profile.fieldSummary')}
                  rows={2}
                  value={proj.summary}
                  onChange={(e) => updateProject(proj.id, { summary: e.target.value })}
                />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
