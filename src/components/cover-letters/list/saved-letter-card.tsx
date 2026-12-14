import { Link } from 'react-router';
import { FileText, Pencil, Trash2 } from 'lucide-react';
import type { CoverLetter, CustomCoverLetterTemplate, CVDocument } from '@/types';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  getLocalizedCoverLetterToneLabel,
  resolveCoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { formatLocalizedShortDate } from '../shared/cover-letter-helpers';

export interface SavedLetterCardProps {
  letter: CoverLetter;
  linkedCv?: CVDocument;
  customTemplates: CustomCoverLetterTemplate[];
  onEdit: (id: string) => void;
  onDelete: (letter: CoverLetter) => void;
}

/**
 * Summary card for a saved cover letter in the My Cover Letters grid.
 */
export function SavedLetterCard({
  letter,
  linkedCv,
  customTemplates,
  onEdit,
  onDelete,
}: SavedLetterCardProps) {
  const { locale, t } = useI18n();
  const letterTemplate = resolveCoverLetterTemplate(
    letter.content.templateId,
    customTemplates,
    locale,
  );
  const letterToneLabel = getLocalizedCoverLetterToneLabel(letter.tone, locale);

  return (
    <Card
      surface="tile"
      padding="sm"
      className="flex flex-col justify-between gap-3"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="accent">{letterToneLabel}</Badge>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    letter.content.accentColor || letterTemplate.accentColor,
                }}
                aria-hidden="true"
              />
              {letterTemplate.name}
            </span>
          </div>
          {letter.isDemo && (
            <Badge tone="neutral">{t('coverLetters.demoBadge')}</Badge>
          )}
        </div>

        <Link
          to={`/cover-letters/${letter.id}`}
          className="block font-display text-[17px] font-semibold leading-snug text-[var(--ink-primary)] hover:text-[var(--accent-fg)]"
        >
          {letter.title}
        </Link>

        <p className="text-[12.5px] text-[var(--ink-secondary)]">
          {letter.roleTitle || t('coverLetters.roleLabel')}
          {letter.companyName ? ` · ${letter.companyName}` : ''}
        </p>

        {linkedCv && (
          <p className="inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
            <FileText className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
            {t('coverLetters.cvBadgeLabel')}{' '}
            <strong className="text-[var(--ink-primary)]">{linkedCv.title}</strong>
          </p>
        )}

        <p className="line-clamp-3 text-[12.5px] leading-relaxed text-[var(--ink-secondary)] border-t border-[var(--border-hairline)] pt-2">
          {letter.content.openingParagraph || t('coverLetters.emptyDraftPreview')}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
        <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
          {t('coverLetters.updatedAt', {
            date: formatLocalizedShortDate(letter.updatedAt, locale),
          })}
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            variant="primary"
            size="sm"
            onClick={() => onEdit(letter.id)}
            leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('common.edit')}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('coverLetters.deleteLetterAria', { title: letter.title })}
            onClick={() => onDelete(letter)}
          >
            <Trash2
              className="h-4 w-4 text-[var(--semantic-danger)]"
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>
    </Card>
  );
}
