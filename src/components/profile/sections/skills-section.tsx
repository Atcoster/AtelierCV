import { Trash2 } from 'lucide-react';
import type { CareerProfile, SkillItem } from '@/types';
import { Button, Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileSectionCard } from './profile-entry-card';
import { createBlankSkill } from './section-factories';
import { updateItemById, type PendingRemoveState } from './section-helpers';

export interface SkillsSectionProps {
  skills: SkillItem[];
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onRequestRemove: (target: PendingRemoveState<'education' | 'skill'>) => void;
}

export function SkillsSection({ skills, onChange, onRequestRemove }: SkillsSectionProps) {
  const { t } = useI18n();

  const updateSkill = (id: string, patch: Partial<SkillItem>) => {
    onChange((prev) => ({
      ...prev,
      skills: updateItemById(prev.skills, id, patch),
    }));
  };

  const addSkill = () => {
    const fresh = createBlankSkill();
    onChange((prev) => ({ ...prev, skills: [...prev.skills, fresh] }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.skills')} (${skills.length})`}
      description={t('profile.skillsDesc')}
      addLabel={t('profile.addEntry')}
      coachTarget="skills"
      onAdd={addSkill}
    >
      {skills.length === 0 ? (
        <p className="text-[13px] text-[var(--ink-muted)]">{t('profile.noSkillsYet')}</p>
      ) : (
        <div className="space-y-2.5">
          {skills.map((skill, idx) => (
            <div
              key={skill.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5"
            >
              <div className="sm:col-span-5">
                <Input
                  aria-label={t('profile.skillNameAria', { n: idx + 1 })}
                  placeholder={t('profile.fieldSkillName')}
                  value={skill.name}
                  onChange={(e) => updateSkill(skill.id, { name: e.target.value })}
                />
              </div>
              <div className="sm:col-span-3">
                <Input
                  aria-label={t('profile.skillCategoryAria', { n: idx + 1 })}
                  placeholder={t('profile.fieldCategory')}
                  value={skill.category}
                  onChange={(e) => updateSkill(skill.id, { category: e.target.value })}
                />
              </div>
              <div className="sm:col-span-3">
                <Select
                  aria-label={t('profile.skillProficiencyAria', { n: idx + 1 })}
                  value={skill.proficiency}
                  onChange={(e) =>
                    updateSkill(skill.id, {
                      proficiency: e.target.value as SkillItem['proficiency'],
                    })
                  }
                  options={[
                    { value: 'foundational', label: t('profile.skillProfFoundational') },
                    { value: 'working', label: t('profile.skillProfWorking') },
                    { value: 'proficient', label: t('profile.skillProfProficient') },
                    { value: 'expert', label: t('profile.skillProfExpert') },
                  ]}
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('profile.removeSkillAria')}
                  onClick={() =>
                    onRequestRemove({
                      type: 'skill',
                      id: skill.id,
                      label: skill.name || t('profile.thisSkill'),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ProfileSectionCard>
  );
}
