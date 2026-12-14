import type { CoverLetter, CoverLetterTone, CVDocument } from '@/types';
import { Card, Input, Select } from '@/components/ui';
import { LOCALE_META, SUPPORTED_LOCALES, useI18n, type AppLocale } from '@/lib/i18n';
import { getTemplateById } from '@/lib/templates';

export interface MetadataEditorCardProps {
  letter: CoverLetter;
  cvs: CVDocument[];
  onUpdateLetter: (updater: (prev: CoverLetter) => CoverLetter) => void;
}

/**
 * Document metadata, linked CV design, tone, language, recipient, and salutation card.
 */
export function MetadataEditorCard({
  letter,
  cvs,
  onUpdateLetter,
}: MetadataEditorCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="md" className="space-y-4">
      <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
        {t('coverLetters.docDesignTitle')}
      </h2>
      <Input
        label={t('coverLetters.docTitleLabel')}
        placeholder={t('coverLetters.documentTitlePlaceholder')}
        value={letter.title}
        onChange={(e) => onUpdateLetter((p) => ({ ...p, title: e.target.value }))}
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Select
          label={t('coverLetters.matchCvDesign')}
          value={letter.cvId ?? ''}
          onChange={(e) =>
            onUpdateLetter((p) => ({ ...p, cvId: e.target.value || null }))
          }
          options={[
            { value: '', label: t('coverLetters.editorialDefault') },
            ...cvs.map((cv) => ({
              value: cv.id,
              label: `${cv.title} (${getTemplateById(cv.templateId)?.name ?? cv.templateId})`,
            })),
          ]}
        />
        <Select
          label={t('coverLetters.toneLabel')}
          value={letter.tone}
          onChange={(e) =>
            onUpdateLetter((p) => ({ ...p, tone: e.target.value as CoverLetterTone }))
          }
          options={[
            { value: 'editorial', label: t('coverLetters.toneEditorial') },
            { value: 'executive', label: t('coverLetters.toneExecutive') },
            { value: 'technical', label: t('coverLetters.toneTechnical') },
            { value: 'warm-collaborative', label: t('coverLetters.toneWarm') },
            { value: 'concise', label: t('coverLetters.toneConcise') },
          ]}
        />
        <Select
          label={t('coverLetters.documentLanguage')}
          value={letter.content.documentLocale ?? 'en'}
          onChange={(e) =>
            onUpdateLetter((p) => ({
              ...p,
              content: {
                ...p.content,
                documentLocale: e.target.value as AppLocale,
              },
            }))
          }
          options={SUPPORTED_LOCALES.map((loc) => ({
            value: loc,
            label: `${LOCALE_META[loc].code} · ${LOCALE_META[loc].nativeName}`,
          }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label={t('coverLetters.companyLabel')}
          placeholder={t('coverLetters.companyPlaceholder')}
          value={letter.companyName}
          onChange={(e) => onUpdateLetter((p) => ({ ...p, companyName: e.target.value }))}
        />
        <Input
          label={t('coverLetters.roleLabel')}
          placeholder={t('coverLetters.rolePlaceholder')}
          value={letter.roleTitle}
          onChange={(e) => onUpdateLetter((p) => ({ ...p, roleTitle: e.target.value }))}
        />
        <Input
          label={t('coverLetters.recipientNameLabel')}
          placeholder={t('coverLetters.recipientNamePlaceholder')}
          value={letter.recipientName}
          onChange={(e) => onUpdateLetter((p) => ({ ...p, recipientName: e.target.value }))}
        />
        <Input
          label={t('coverLetters.recipientTitleLabel')}
          placeholder={t('coverLetters.recipientTitlePlaceholder')}
          value={letter.content.recipientTitle}
          onChange={(e) =>
            onUpdateLetter((p) => ({
              ...p,
              content: { ...p.content, recipientTitle: e.target.value },
            }))
          }
        />
        <Input
          label={t('coverLetters.dateLineLabel')}
          placeholder={t('coverLetters.dateLinePlaceholder')}
          value={letter.content.dateLine}
          onChange={(e) =>
            onUpdateLetter((p) => ({
              ...p,
              content: { ...p.content, dateLine: e.target.value },
            }))
          }
        />
        <Input
          label={t('coverLetters.salutationLabel')}
          placeholder={t('coverLetters.salutationPlaceholder')}
          value={letter.content.salutation}
          onChange={(e) =>
            onUpdateLetter((p) => ({
              ...p,
              content: { ...p.content, salutation: e.target.value },
            }))
          }
        />
      </div>
    </Card>
  );
}
