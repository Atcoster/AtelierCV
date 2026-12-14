import { Plus, Trash2 } from 'lucide-react';
import { Button, Card, Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, CertificationItem, LanguageItem } from '@/types';
import {
  createEmptyCertification,
  createEmptyLanguage,
  removeById,
  updateById,
} from '../profile-item-helpers';

export interface ReviewCertLangCardProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
  registerSectionRef: (key: string, el: HTMLDivElement | null) => void;
}

export function ReviewCertificationsCard({
  profile,
  onChange,
  registerSectionRef,
}: ReviewCertLangCardProps) {
  const { t } = useI18n();
  const updateCert = (id: string, patch: Partial<CertificationItem>) =>
    onChange({ ...profile, certifications: updateById(profile.certifications, id, patch) });

  return (
    <div ref={(el) => registerSectionRef('certifications', el)}>
      <Card surface="tile" padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('profile.certifications')} ({profile.certifications.length})
          </h4>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...profile,
                certifications: [...profile.certifications, createEmptyCertification()],
              })
            }
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('create.addCertification')}
          </Button>
        </div>
        {profile.certifications.length === 0 ? (
          <p className="text-[13px] text-[var(--ink-muted)]">
            {t('create.noCertificationsExtracted')}
          </p>
        ) : (
          <div className="space-y-2.5">
            {profile.certifications.map((cert) => (
              <div
                key={cert.id}
                className="grid grid-cols-1 sm:grid-cols-[1.3fr_1fr_0.7fr_auto] gap-2.5 items-end rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3"
              >
                <Input
                  label={t('profile.fieldCertification')}
                  value={cert.name}
                  onChange={(e) => updateCert(cert.id, { name: e.target.value })}
                />
                <Input
                  label={t('profile.fieldIssuer')}
                  value={cert.issuer}
                  onChange={(e) => updateCert(cert.id, { issuer: e.target.value })}
                />
                <Input
                  label={t('create.fieldIssued')}
                  placeholder="2024"
                  value={cert.issueDate}
                  onChange={(e) => updateCert(cert.id, { issueDate: e.target.value })}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('create.removeCertificationAria', {
                    name: cert.name || t('profile.fieldCertification'),
                  })}
                  onClick={() =>
                    onChange({
                      ...profile,
                      certifications: removeById(profile.certifications, cert.id),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function ReviewLanguagesCard({
  profile,
  onChange,
  registerSectionRef,
}: ReviewCertLangCardProps) {
  const { t } = useI18n();
  const updateLang = (id: string, patch: Partial<LanguageItem>) =>
    onChange({ ...profile, languages: updateById(profile.languages, id, patch) });

  const languageProficiencyOptions: Array<{
    value: LanguageItem['proficiency'];
    label: string;
  }> = [
    { value: 'Native', label: t('profile.langProfNative') },
    { value: 'Bilingual', label: t('profile.langProfBilingual') },
    { value: 'Full Professional', label: t('profile.langProfFullProfessional') },
    { value: 'Professional Working', label: t('profile.langProfProfessionalWorking') },
    { value: 'Limited Working', label: t('profile.langProfLimitedWorking') },
    { value: 'Elementary', label: t('profile.langProfElementary') },
  ];

  return (
    <div ref={(el) => registerSectionRef('languages', el)}>
      <Card surface="tile" padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('profile.languages')} ({profile.languages.length})
          </h4>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...profile,
                languages: [...profile.languages, createEmptyLanguage()],
              })
            }
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('create.addLanguage')}
          </Button>
        </div>
        {profile.languages.length === 0 ? (
          <p className="text-[13px] text-[var(--ink-muted)]">
            {t('create.noLanguagesExtracted')}
          </p>
        ) : (
          <div className="space-y-2.5">
            {profile.languages.map((lang) => (
              <div
                key={lang.id}
                className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_0.55fr_auto] gap-2.5 items-end rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3"
              >
                <Input
                  label={t('profile.fieldLanguage')}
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
                  options={languageProficiencyOptions}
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
                  aria-label={t('create.removeLanguageAria', {
                    name: lang.language || t('profile.fieldLanguage'),
                  })}
                  onClick={() =>
                    onChange({
                      ...profile,
                      languages: removeById(profile.languages, lang.id),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
