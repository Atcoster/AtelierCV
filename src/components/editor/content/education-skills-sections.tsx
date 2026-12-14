import { Plus } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { EducationItem, SkillItem } from '@/types';
import { createClientId } from '../types/sections';
import { removeById, updateById } from './list-helpers';
import { ListItemCardHeader } from './shared-parts';
import type { SectionBodyProps } from './types';

export function EducationSection({ profile, onProfileChange }: SectionBodyProps) {
  const { t } = useI18n();

  const patchEducation = (id: string, patch: Partial<EducationItem>) => {
    onProfileChange({
      ...profile,
      education: updateById(profile.education, id, patch),
    });
  };

  return (
    <div className="space-y-3">
      {profile.education.map((edu) => (
        <div
          key={edu.id}
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2"
        >
          <ListItemCardHeader
            title={edu.degree || t('editor.fieldDegree')}
            onRemove={() =>
              onProfileChange({
                ...profile,
                education: removeById(profile.education, edu.id),
              })
            }
            removeLabel={t('editor.removeEducation')}
          />
          <Input
            label={t('editor.fieldInstitution')}
            value={edu.institution}
            onChange={(e) => patchEducation(edu.id, { institution: e.target.value })}
          />
          <Input
            label={t('editor.fieldDegree')}
            value={edu.degree}
            onChange={(e) => patchEducation(edu.id, { degree: e.target.value })}
          />
          <div className="grid grid-cols-1 @[260px]:grid-cols-2 gap-2">
            <Input
              label={t('editor.fieldStart')}
              value={edu.startDate}
              onChange={(e) => patchEducation(edu.id, { startDate: e.target.value })}
            />
            <Input
              label={t('editor.fieldEnd')}
              value={edu.endDate}
              onChange={(e) => patchEducation(edu.id, { endDate: e.target.value })}
            />
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          onProfileChange({
            ...profile,
            education: [
              ...profile.education,
              {
                id: createClientId(),
                institution: '',
                degree: '',
                fieldOfStudy: '',
                location: '',
                startDate: '',
                endDate: '',
                gpaOrGrade: '',
                honors: '',
                coursework: [],
                sourceRefs: [{ sourceType: 'manual' }],
              },
            ],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addEducation')}
      </Button>
    </div>
  );
}

export function SkillsSection({ profile, onProfileChange }: SectionBodyProps) {
  const { t } = useI18n();

  const patchSkill = (id: string, patch: Partial<SkillItem>) => {
    onProfileChange({
      ...profile,
      skills: updateById(profile.skills, id, patch),
    });
  };

  return (
    <div className="space-y-2.5">
      {profile.skills.map((skill) => (
        <div
          key={skill.id}
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-2"
        >
          <ListItemCardHeader
            titleNode={
              <Input
                aria-label={t('editor.fieldSkillName')}
                placeholder={t('editor.fieldSkillName')}
                value={skill.name}
                onChange={(e) => patchSkill(skill.id, { name: e.target.value })}
              />
            }
            onRemove={() =>
              onProfileChange({
                ...profile,
                skills: removeById(profile.skills, skill.id),
              })
            }
            removeLabel={t('editor.removeSkill')}
          />
          <div className="grid grid-cols-1 @[440px]:grid-cols-2 gap-2">
            <Input
              aria-label={t('editor.fieldSkillGroup')}
              placeholder={t('editor.skillGroupPlaceholder')}
              value={skill.category}
              onChange={(e) => patchSkill(skill.id, { category: e.target.value })}
            />
            <Select
              aria-label={t('editor.fieldSkillProficiency')}
              value={skill.proficiency}
              onChange={(e) =>
                patchSkill(skill.id, {
                  proficiency: e.target.value as SkillItem['proficiency'],
                })
              }
              options={[
                { value: 'foundational', label: t('editor.profFoundational') },
                { value: 'working', label: t('editor.profWorking') },
                { value: 'proficient', label: t('editor.profProficient') },
                { value: 'expert', label: t('editor.profExpert') },
              ]}
            />
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          onProfileChange({
            ...profile,
            skills: [
              ...profile.skills,
              {
                id: createClientId(),
                name: '',
                category: 'Core',
                proficiency: 'proficient',
                sourceRefs: [{ sourceType: 'manual' }],
              },
            ],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addSkill')}
      </Button>
    </div>
  );
}
