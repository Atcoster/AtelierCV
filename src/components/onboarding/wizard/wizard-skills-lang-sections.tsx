import { Plus, Trash2 } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, LanguageItem, SkillItem } from '@/types';
import { removeById, updateById } from '../profile-item-helpers';
import { createEmptyLanguage, createEmptySkill } from './wizard-helpers';

export interface WizardSkillsLangProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
}

export function WizardSkillsSection({ profile, onChange }: WizardSkillsLangProps) {
  const { t } = useI18n();
  const updateSkill = (id: string, patch: Partial<SkillItem>) =>
    onChange({ ...profile, skills: updateById(profile.skills, id, patch) });

  return (
    <div className="space-y-3">
      {profile.skills.map((skill) => (
        <div
          key={skill.id}
          className="grid grid-cols-1 sm:grid-cols-[1fr_160px_160px_auto] gap-2.5 items-end rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3"
        >
          <Input
            label={t('create.wizardSkillLabel')}
            placeholder={t('create.wizardSkillPlaceholder')}
            value={skill.name}
            onChange={(e) => updateSkill(skill.id, { name: e.target.value })}
          />
          <Input
            label={t('create.wizardGroupLabel')}
            placeholder={t('create.wizardGroupPlaceholder')}
            value={skill.category}
            onChange={(e) => updateSkill(skill.id, { category: e.target.value })}
          />
          <Select
            label={t('profile.fieldProficiency')}
            value={skill.proficiency}
            onChange={(e) =>
              updateSkill(skill.id, { proficiency: e.target.value as SkillItem['proficiency'] })
            }
            options={[
              { value: 'foundational', label: t('profile.skillProfFoundational') },
              { value: 'working', label: t('profile.skillProfWorking') },
              { value: 'proficient', label: t('profile.skillProfProficient') },
              { value: 'expert', label: t('profile.skillProfExpert') },
            ]}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('profile.removeSkillAria')}
            onClick={() =>
              onChange({ ...profile, skills: removeById(profile.skills, skill.id) })
            }
          >
            <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        onClick={() => onChange({ ...profile, skills: [...profile.skills, createEmptySkill()] })}
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('create.addSkill')}
      </Button>
    </div>
  );
}

export function WizardLanguagesSection({ profile, onChange }: WizardSkillsLangProps) {
  const { t } = useI18n();
  const updateLang = (id: string, patch: Partial<LanguageItem>) =>
    onChange({ ...profile, languages: updateById(profile.languages, id, patch) });

  return (
    <div className="space-y-3">
      {profile.languages.map((lang) => (
        <div
          key={lang.id}
          className="grid grid-cols-1 sm:grid-cols-[1fr_200px_110px_auto] gap-2.5 items-end rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3"
        >
          <Input
            label={t('profile.fieldLanguage')}
            placeholder={t('create.wizardLangPlaceholder')}
            value={lang.language}
            onChange={(e) => updateLang(lang.id, { language: e.target.value })}
          />
          <Select
            label={t('profile.fieldProficiency')}
            value={lang.proficiency}
            onChange={(e) =>
              updateLang(lang.id, {
                proficiency: e.target.value as LanguageItem['proficiency'],
              })
            }
            options={[
              { value: 'Native', label: t('profile.langProfNative') },
              { value: 'Bilingual', label: t('profile.langProfBilingual') },
              { value: 'Full Professional', label: t('profile.langProfFullProfessional') },
              { value: 'Professional Working', label: t('profile.langProfProfessionalWorking') },
              { value: 'Limited Working', label: t('profile.langProfLimitedWorking') },
              { value: 'Elementary', label: t('profile.langProfElementary') },
            ]}
          />
          <Input
            label={t('profile.fieldCefr')}
            placeholder="C1"
            value={lang.cefrLevel ?? ''}
            onChange={(e) => updateLang(lang.id, { cefrLevel: e.target.value })}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('profile.removeLanguageAria')}
            onClick={() =>
              onChange({ ...profile, languages: removeById(profile.languages, lang.id) })
            }
          >
            <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          onChange({ ...profile, languages: [...profile.languages, createEmptyLanguage()] })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('create.addLanguage')}
      </Button>
    </div>
  );
}
