import { Plus, Trash2 } from 'lucide-react';
import { Button, Card, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, EducationItem, SkillItem } from '@/types';
import {
  createEmptyEducation,
  createEmptySkill,
  removeById,
  updateById,
} from '../profile-item-helpers';

export interface ReviewEduSkillsProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
  registerSectionRef: (key: string, el: HTMLDivElement | null) => void;
}

export function ReviewEducationCard({
  profile,
  onChange,
  registerSectionRef,
}: ReviewEduSkillsProps) {
  const { t } = useI18n();
  const updateEdu = (id: string, patch: Partial<EducationItem>) =>
    onChange({ ...profile, education: updateById(profile.education, id, patch) });

  return (
    <div ref={(el) => registerSectionRef('education', el)}>
      <Card surface="tile" padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('profile.education')} ({profile.education.length})
          </h4>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({ ...profile, education: [...profile.education, createEmptyEducation()] })
            }
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('create.addDegree')}
          </Button>
        </div>
        {profile.education.map((edu) => (
          <div
            key={edu.id}
            data-coach-target={edu.id}
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3"
          >
            <Input
              label={t('profile.fieldDegree')}
              value={edu.degree}
              onChange={(e) => updateEdu(edu.id, { degree: e.target.value })}
            />
            <Input
              label={t('profile.fieldFieldOfStudy')}
              value={edu.fieldOfStudy}
              onChange={(e) => updateEdu(edu.id, { fieldOfStudy: e.target.value })}
            />
            <Input
              label={t('profile.fieldInstitution')}
              value={edu.institution}
              onChange={(e) => updateEdu(edu.id, { institution: e.target.value })}
            />
            <div className="flex items-end gap-2">
              <Input
                label={t('create.fieldStartShort')}
                placeholder="2016"
                value={edu.startDate}
                onChange={(e) => updateEdu(edu.id, { startDate: e.target.value })}
              />
              <Input
                label={t('create.fieldEndShort')}
                placeholder="2020"
                value={edu.endDate}
                onChange={(e) => updateEdu(edu.id, { endDate: e.target.value })}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('create.removeEducationAria')}
                onClick={() =>
                  onChange({ ...profile, education: removeById(profile.education, edu.id) })
                }
              >
                <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ReviewSkillsCard({
  profile,
  onChange,
  registerSectionRef,
}: ReviewEduSkillsProps) {
  const { t } = useI18n();
  const updateSkill = (id: string, patch: Partial<SkillItem>) =>
    onChange({ ...profile, skills: updateById(profile.skills, id, patch) });

  const removeDuplicateSkills = () => {
    const seen = new Set<string>();
    const deduped = profile.skills.filter((s) => {
      const key = s.name.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    onChange({ ...profile, skills: deduped });
  };

  return (
    <div data-coach-target="skills" ref={(el) => registerSectionRef('skills', el)}>
      <Card surface="tile" padding="md" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('profile.skills')} ({profile.skills.length})
          </h4>
          <div className="flex items-center gap-2">
            {profile.skills.length > 1 && (
              <Button variant="ghost" size="sm" onClick={removeDuplicateSkills}>
                {t('create.removeDuplicates')}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({ ...profile, skills: [...profile.skills, createEmptySkill()] })
              }
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              {t('create.addSkill')}
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {profile.skills.map((skill) => (
            <div
              key={skill.id}
              className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2"
            >
              <input
                type="text"
                aria-label={t('profile.fieldSkillName')}
                value={skill.name}
                onChange={(e) => updateSkill(skill.id, { name: e.target.value })}
                className="w-full min-w-0 bg-transparent px-2 text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('create.deleteSkillAria', {
                  name: skill.name || t('profile.thisSkill'),
                })}
                onClick={() =>
                  onChange({ ...profile, skills: removeById(profile.skills, skill.id) })
                }
              >
                <Trash2 className="h-3.5 w-3.5 text-[var(--semantic-danger)]" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
