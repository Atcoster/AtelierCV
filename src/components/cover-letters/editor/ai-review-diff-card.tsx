import { Check, X } from 'lucide-react';
import type { CoverLetter } from '@/types';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { PendingAiDraft } from './types';

export interface AiReviewDiffCardProps {
  letter: CoverLetter;
  pendingDraft: PendingAiDraft;
  onDiscard: () => void;
  onApply: () => void;
}

/**
 * Side-by-side review card comparing the current letter draft against a proposed AI polish.
 */
export function AiReviewDiffCard({
  letter,
  pendingDraft,
  onDiscard,
  onApply,
}: AiReviewDiffCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="elevated" padding="md" className="border-[var(--accent)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              {t('coverLetters.reviewHeading', { template: pendingDraft.templateName })}
            </h2>
            <Badge tone="info">
              {pendingDraft.mode === 'llm'
                ? pendingDraft.providerUsed
                : t('coverLetters.groundedLocalBadge')}
            </Badge>
          </div>
          <p className="mt-0.5 text-[12.5px] text-[var(--ink-secondary)]">
            {t('coverLetters.reviewSubtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onDiscard}
            leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('coverLetters.discardButton')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onApply}
            leftIcon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('coverLetters.applyChangesButton')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5 space-y-2">
          <span className="text-[11.5px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            {t('coverLetters.currentDraftLabel')}
          </span>
          <p className="font-medium text-[var(--ink-primary)]">
            {letter.content.salutation}
          </p>
          <p className="leading-relaxed text-[var(--ink-secondary)]">
            {letter.content.openingParagraph}
          </p>
          {letter.content.bodyParagraphs.map((p, i) => (
            <p key={i} className="leading-relaxed text-[var(--ink-secondary)]">
              {p}
            </p>
          ))}
          <p className="leading-relaxed text-[var(--ink-secondary)]">
            {letter.content.closingParagraph}
          </p>
        </div>

        <div className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-tint)]/55 p-3.5 space-y-2">
          <span className="text-[11.5px] font-semibold uppercase tracking-wide text-[var(--accent-fg)]">
            {t('coverLetters.proposedDraftLabel', { template: pendingDraft.templateName })}
          </span>
          <p className="font-medium text-[var(--ink-primary)]">
            {pendingDraft.content.salutation}
          </p>
          <p className="leading-relaxed text-[var(--ink-primary)]">
            {pendingDraft.content.openingParagraph}
          </p>
          {pendingDraft.content.bodyParagraphs.map((p, i) => (
            <p key={i} className="leading-relaxed text-[var(--ink-primary)]">
              {p}
            </p>
          ))}
          <p className="leading-relaxed text-[var(--ink-primary)]">
            {pendingDraft.content.closingParagraph}
          </p>
        </div>
      </div>

      {pendingDraft.factualWarnings.length > 0 && (
        <p className="text-[12px] text-[var(--semantic-warning)]">
          {t('coverLetters.factualNotesLabel')} {pendingDraft.factualWarnings.join(' · ')}
        </p>
      )}
    </Card>
  );
}
