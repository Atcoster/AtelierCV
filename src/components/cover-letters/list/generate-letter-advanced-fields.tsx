import type { CoverLetterTone, CVDocument, JobAnalysis } from '@/types';
import type { VacancyAnalysisResult } from '@/components/shared/vacancy-input-assistant';
import { Input, Select } from '@/components/ui';
import { LOCALE_META, SUPPORTED_LOCALES, useI18n, type AppLocale } from '@/lib/i18n';

export interface GenerateLetterAdvancedFieldsProps {
  analyses: JobAnalysis[];
  jobAnalysisId: string;
  onJobAnalysisIdChange: (id: string) => void;
  onVacancyAnalysisChange: (result: VacancyAnalysisResult | null) => void;
  selectedCv?: CVDocument;
  companyName: string;
  onCompanyNameChange: (value: string) => void;
  roleTitle: string;
  onRoleTitleChange: (value: string) => void;
  recipientName: string;
  onRecipientNameChange: (value: string) => void;
  onJobDescriptionChange: (value: string) => void;
  tone: CoverLetterTone | '';
  onToneChange: (value: CoverLetterTone | '') => void;
  selectedTemplateToneLabel: string;
  length: 'short' | 'standard' | 'detailed';
  onLengthChange: (value: 'short' | 'standard' | 'detailed') => void;
  documentLocale: AppLocale;
  onDocumentLocaleChange: (value: AppLocale) => void;
}

/**
 * Collapsible advanced overrides for the Generate Cover Letter dialog.
 */
export function GenerateLetterAdvancedFields({
  analyses,
  jobAnalysisId,
  onJobAnalysisIdChange,
  onVacancyAnalysisChange,
  selectedCv,
  companyName,
  onCompanyNameChange,
  roleTitle,
  onRoleTitleChange,
  recipientName,
  onRecipientNameChange,
  onJobDescriptionChange,
  tone,
  onToneChange,
  selectedTemplateToneLabel,
  length,
  onLengthChange,
  documentLocale,
  onDocumentLocaleChange,
}: GenerateLetterAdvancedFieldsProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-3 border-t border-[var(--border-hairline)] p-3.5">
      {analyses.length > 0 && (
        <Select
          label={t('coverLetters.savedAnalysisLabel')}
          value={jobAnalysisId}
          onChange={(e) => {
            const id = e.target.value;
            onJobAnalysisIdChange(id);
            const found = analyses.find((a) => a.id === id);
            if (found) {
              onCompanyNameChange(found.companyName);
              onRoleTitleChange(found.jobTitle);
              onJobDescriptionChange(found.rawDescription);
              onVacancyAnalysisChange({
                jobAnalysis: found,
                designRecommendation: found.designRecommendation ?? null,
              });
            } else {
              onVacancyAnalysisChange(null);
            }
          }}
          options={[
            { value: '', label: t('coverLetters.savedAnalysisNone') },
            ...analyses.map((a) => ({
              value: a.id,
              label: `${a.companyName} — ${a.jobTitle}`,
            })),
          ]}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label={t('coverLetters.targetCompanyLabel')}
          placeholder={selectedCv?.targetCompany || t('coverLetters.autoDetectPlaceholder')}
          value={companyName}
          onChange={(e) => onCompanyNameChange(e.target.value)}
        />
        <Input
          label={t('coverLetters.targetRoleLabel')}
          placeholder={selectedCv?.targetRole || t('coverLetters.autoDetectPlaceholder')}
          value={roleTitle}
          onChange={(e) => onRoleTitleChange(e.target.value)}
        />
        <Input
          label={t('coverLetters.recipientLabel')}
          placeholder={t('coverLetters.recipientPlaceholder')}
          value={recipientName}
          onChange={(e) => onRecipientNameChange(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Select
          label={t('coverLetters.toneOverrideLabel')}
          value={tone}
          onChange={(e) => onToneChange(e.target.value as CoverLetterTone | '')}
          options={[
            {
              value: '',
              label: t('coverLetters.toneTemplateDefault', {
                tone: selectedTemplateToneLabel,
              }),
            },
            { value: 'editorial', label: t('coverLetters.toneOptionEditorial') },
            { value: 'executive', label: t('coverLetters.toneOptionExecutive') },
            { value: 'technical', label: t('coverLetters.toneOptionTechnical') },
            { value: 'warm-collaborative', label: t('coverLetters.toneOptionWarm') },
            { value: 'concise', label: t('coverLetters.toneOptionConcise') },
          ]}
        />

        <Select
          label={t('coverLetters.targetLengthLabel')}
          value={length}
          onChange={(e) =>
            onLengthChange(e.target.value as 'short' | 'standard' | 'detailed')
          }
          options={[
            { value: 'short', label: t('coverLetters.lengthShortWords') },
            { value: 'standard', label: t('coverLetters.lengthStandardWords') },
            { value: 'detailed', label: t('coverLetters.lengthDetailedWords') },
          ]}
        />

        <Select
          label={t('coverLetters.documentLanguage')}
          value={documentLocale}
          onChange={(e) => onDocumentLocaleChange(e.target.value as AppLocale)}
          options={SUPPORTED_LOCALES.map((loc) => ({
            value: loc,
            label: `${LOCALE_META[loc].code} · ${LOCALE_META[loc].nativeName}`,
          }))}
        />
      </div>
    </div>
  );
}
