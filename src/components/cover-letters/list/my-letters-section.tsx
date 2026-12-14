import { Mail, Plus, Search } from 'lucide-react';
import type { CoverLetter, CustomCoverLetterTemplate, CVDocument } from '@/types';
import { Badge, Button, EmptyState, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { SavedLetterCard } from './saved-letter-card';

export interface MyLettersSectionProps {
  totalLettersCount: number;
  filteredLetters: CoverLetter[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  cvMap: Map<string, CVDocument>;
  customTemplates: CustomCoverLetterTemplate[];
  onCreateLetter: () => void;
  onEditLetter: (id: string) => void;
  onDeleteLetter: (letter: CoverLetter) => void;
}

/**
 * Searchable grid of the user's saved cover letters with empty states.
 */
export function MyLettersSection({
  totalLettersCount,
  filteredLetters,
  searchQuery,
  onSearchQueryChange,
  cvMap,
  customTemplates,
  onCreateLetter,
  onEditLetter,
  onDeleteLetter,
}: MyLettersSectionProps) {
  const { t } = useI18n();

  return (
    <section aria-labelledby="my-cover-letters-heading" className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
          <h2
            id="my-cover-letters-heading"
            className="font-display text-[18px] font-semibold text-[var(--ink-primary)]"
          >
            {t('coverLetters.myLettersHeading')}
          </h2>
          <Badge tone="neutral" className="tabular-nums">
            {totalLettersCount}
          </Badge>
        </div>

        <div className="w-full sm:w-72">
          <Input
            aria-label={t('common.search')}
            placeholder={t('coverLetters.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            leftAddon={<Search className="h-4 w-4" aria-hidden="true" />}
          />
        </div>
      </div>

      {totalLettersCount === 0 ? (
        <EmptyState
          icon={<Mail className="h-5 w-5" aria-hidden="true" />}
          title={t('coverLetters.emptyTitle')}
          description={t('coverLetters.emptyBody')}
          action={
            <Button
              variant="primary"
              onClick={onCreateLetter}
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              {t('coverLetters.newLetter')}
            </Button>
          }
        />
      ) : filteredLetters.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" aria-hidden="true" />}
          title={t('coverLetters.noMatchingTitle')}
          description={t('coverLetters.noMatchingDesc')}
          action={
            <Button variant="outline" onClick={() => onSearchQueryChange('')}>
              {t('coverLetters.clearSearch')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLetters.map((letter) => (
            <SavedLetterCard
              key={letter.id}
              letter={letter}
              linkedCv={letter.cvId ? cvMap.get(letter.cvId) : undefined}
              customTemplates={customTemplates}
              onEdit={onEditLetter}
              onDelete={onDeleteLetter}
            />
          ))}
        </div>
      )}
    </section>
  );
}
