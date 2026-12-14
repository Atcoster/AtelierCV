import type { CareerProfile, ProjectItem } from '@/types';
import { Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileEntryHeader, ProfileSectionCard } from './profile-entry-card';
import { createBlankProject } from './section-factories';
import { parseCommaList, updateItemById, type PendingRemoveState } from './section-helpers';

export interface ProjectsSectionProps {
  projects: ProjectItem[];
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onRequestRemove: (target: PendingRemoveState<'certification' | 'language' | 'project'>) => void;
}

export function ProjectsSection({
  projects,
  onChange,
  onRequestRemove,
}: ProjectsSectionProps) {
  const { t } = useI18n();

  const updateProject = (id: string, patch: Partial<ProjectItem>) => {
    onChange((prev) => ({
      ...prev,
      projects: updateItemById(prev.projects, id, patch),
    }));
  };

  const addProject = () => {
    const fresh = createBlankProject();
    onChange((prev) => ({ ...prev, projects: [...prev.projects, fresh] }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.projects')} (${projects.length})`}
      description={t('profile.projectsDesc')}
      addLabel={t('profile.addEntry')}
      onAdd={addProject}
    >
      {projects.map((proj) => (
        <div
          key={proj.id}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3"
        >
          <ProfileEntryHeader
            title={proj.name || t('profile.newProject')}
            removeAriaLabel={t('profile.removeProjectAria')}
            onRemove={() =>
              onRequestRemove({
                type: 'project',
                id: proj.id,
                label: proj.name || t('profile.thisProject'),
              })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <Input
              label={t('profile.fieldTechnologies')}
              value={proj.technologies.join(', ')}
              onChange={(e) =>
                updateProject(proj.id, { technologies: parseCommaList(e.target.value) })
              }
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
    </ProfileSectionCard>
  );
}
