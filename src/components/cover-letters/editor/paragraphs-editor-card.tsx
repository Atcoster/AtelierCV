import { Plus, Trash2 } from 'lucide-react';
import type { CoverLetter } from '@/types';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { CoverLetterParagraphField } from './paragraph-ai-toolbar';

export interface ParagraphsEditorCardProps {
  letter: CoverLetter;
  onUpdateLetter: (updater: (prev: CoverLetter) => CoverLetter) => void;
}

/**
 * Opening, dynamic body paragraphs, closing, sign-off, and signature editor card.
 */
export function ParagraphsEditorCard({
  letter,
  onUpdateLetter,
}: ParagraphsEditorCardProps) {
  const { t } = useI18n();
  const bodyWords = [
    letter.content.openingParagraph,
    ...letter.content.bodyParagraphs,
    letter.content.closingParagraph,
  ]
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(bodyWords / 200));

  return (
    <Card surface="tile" padding="md" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
            {t('coverLetters.paragraphsTitle')}
          </h2>
          <Badge tone="neutral" className="tabular-nums">
            {t('coverLetters.wordCountReading', { words: bodyWords, mins: readingMinutes })}
          </Badge>
          {bodyWords > 420 && (
            <Badge tone="warning" className="tabular-nums">
              {t('coverLetters.onePageOverflowWarning')}
            </Badge>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onUpdateLetter((p) => ({
              ...p,
              content: {
                ...p.content,
                bodyParagraphs: [...p.content.bodyParagraphs, ''],
              },
            }))
          }
          leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('coverLetters.addBodyParagraph')}
        </Button>
      </div>

      <CoverLetterParagraphField
        letterId={letter.id}
        label={t('coverLetters.openingLabel')}
        placeholder={t('coverLetters.openingPlaceholder')}
        rows={4}
        value={letter.content.openingParagraph}
        onChange={(next) =>
          onUpdateLetter((p) => ({
            ...p,
            content: { ...p.content, openingParagraph: next },
          }))
        }
      />

      {letter.content.bodyParagraphs.map((para, idx) => (
        <CoverLetterParagraphField
          key={idx}
          letterId={letter.id}
          label={t('coverLetters.bodyParagraphN', { n: idx + 1 })}
          placeholder={t('coverLetters.bodyPlaceholder')}
          rows={4}
          value={para}
          onChange={(next) =>
            onUpdateLetter((p) => ({
              ...p,
              content: {
                ...p.content,
                bodyParagraphs: p.content.bodyParagraphs.map((item, i) =>
                  i === idx ? next : item,
                ),
              },
            }))
          }
          extraAction={
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                onUpdateLetter((p) => ({
                  ...p,
                  content: {
                    ...p.content,
                    bodyParagraphs: p.content.bodyParagraphs.filter((_, i) => i !== idx),
                  },
                }))
              }
              leftIcon={
                <Trash2
                  className="h-3.5 w-3.5 text-[var(--semantic-danger)]"
                  aria-hidden="true"
                />
              }
            >
              {t('common.remove')}
            </Button>
          }
        />
      ))}

      <CoverLetterParagraphField
        letterId={letter.id}
        label={t('coverLetters.closingLabel')}
        placeholder={t('coverLetters.closingPlaceholder')}
        rows={3}
        value={letter.content.closingParagraph}
        onChange={(next) =>
          onUpdateLetter((p) => ({
            ...p,
            content: { ...p.content, closingParagraph: next },
          }))
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label={t('coverLetters.signOffLabel')}
          placeholder={t('coverLetters.signOffPlaceholder')}
          value={letter.content.signOff}
          onChange={(e) =>
            onUpdateLetter((p) => ({
              ...p,
              content: { ...p.content, signOff: e.target.value },
            }))
          }
        />
        <Input
          label={t('coverLetters.signatureNameLabel')}
          placeholder={t('coverLetters.signatureNamePlaceholder')}
          value={letter.content.signatureName}
          onChange={(e) =>
            onUpdateLetter((p) => ({
              ...p,
              content: { ...p.content, signatureName: e.target.value },
            }))
          }
        />
      </div>
    </Card>
  );
}
