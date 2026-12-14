import { Trash2 } from 'lucide-react';
import type { CareerProfile, LanguageItem } from '@/types';
import { Button, Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileSectionCard } from './profile-entry-card';
import { createBlankLanguage } from './section-factories';
import { updateItemById, type PendingRemoveState } from './section-helpers';

export interface LanguagesSectionProps {
  languages: LanguageItem[];
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onRequestRemove: (target: PendingRemoveState<'certification' | 'language' | 'project'>) => void;
}

export function LanguagesSection({
  languages,
  onChange,
  onRequestRemove,
}: LanguagesSectionProps) {
  const { t } = useI18n();

  const updateLang = (id: string, patch: Partial<LanguageItem>) => {
    onChange((prev) => ({
      ...prev,
      languages: updateItemById(prev.languages, id, patch),
    }));
  };

  const addLanguage = () => {
    const fresh = createBlankLanguage();
    onChange((prev) => ({ ...prev, languages: [...prev.languages, fresh] }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.languages')} (${languages.length})`}
      description={t('profile.languagesDesc')}
      addLabel={t('profile.addEntry')}
      onAdd={addLanguage}
    >
      {languages.map((lang, idx) => (
        <div
          key={lang.id}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5"
        >
          <div className="sm:col-span-5">
            <Input
              aria-label={t('profile.languageIndexAria', { n: idx + 1 })}
              placeholder={t('profile.placeholderLanguage')}
              value={lang.language}
              onChange={(e) => updateLang(lang.id, { language: e.target.value })}
            />
          </div>
          <div className="sm:col-span-4">
            <Select
              aria-label={t('profile.languageProfAria', { n: idx + 1 })}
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
          </div>
          <div className="sm:col-span-2">
            <Input
              aria-label={t('profile.languageCefrAria', { n: idx + 1 })}
              placeholder="C1"
              value={lang.cefrLevel ?? ''}
              onChange={(e) => updateLang(lang.id, { cefrLevel: e.target.value })}
            />
          </div>
          <div className="sm:col-span-1 flex justify-end">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('profile.removeLanguageAria')}
              onClick={() =>
                onRequestRemove({
                  type: 'language',
                  id: lang.id,
                  label: lang.language || t('profile.thisLanguage'),
                })
              }
            >
              <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ))}
    </ProfileSectionCard>
  );
}
