import { Plus } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { LanguageItem } from '@/types';
import { createClientId } from '../types/sections';
import { removeById, updateById } from './list-helpers';
import { ListItemCardHeader } from './shared-parts';
import type { SectionBodyProps } from './types';

export function LanguagesSection({ profile, onProfileChange }: SectionBodyProps) {
  const { t } = useI18n();

  const patchLanguage = (id: string, patch: Partial<LanguageItem>) => {
    onProfileChange({
      ...profile,
      languages: updateById(profile.languages, id, patch),
    });
  };

  return (
    <div className="space-y-2.5">
      {profile.languages.map((lang) => (
        <div
          key={lang.id}
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-2"
        >
          <ListItemCardHeader
            titleNode={
              <Input
                aria-label={t('editor.fieldLanguage')}
                placeholder={t('editor.fieldLanguage')}
                value={lang.language}
                onChange={(e) => patchLanguage(lang.id, { language: e.target.value })}
              />
            }
            onRemove={() =>
              onProfileChange({
                ...profile,
                languages: removeById(profile.languages, lang.id),
              })
            }
            removeLabel={t('editor.removeLanguage')}
          />
          <Select
            aria-label={t('editor.fieldLanguageProficiency')}
            value={lang.proficiency}
            onChange={(e) =>
              patchLanguage(lang.id, {
                proficiency: e.target.value as LanguageItem['proficiency'],
              })
            }
            options={[
              { value: 'Native', label: t('editor.langNative') },
              { value: 'Bilingual', label: t('editor.langBilingual') },
              { value: 'Full Professional', label: t('editor.langFullProfessional') },
              { value: 'Professional Working', label: t('editor.langProfessionalWorking') },
              { value: 'Limited Working', label: t('editor.langLimitedWorking') },
              { value: 'Elementary', label: t('editor.langElementary') },
            ]}
          />
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          onProfileChange({
            ...profile,
            languages: [
              ...profile.languages,
              {
                id: createClientId(),
                language: '',
                proficiency: 'Full Professional',
                cefrLevel: '',
                sourceRefs: [{ sourceType: 'manual' }],
              },
            ],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addLanguage')}
      </Button>
    </div>
  );
}
