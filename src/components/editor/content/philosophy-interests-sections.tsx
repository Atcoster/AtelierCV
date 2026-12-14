import { X } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { createClientId } from '../types/sections';
import { removeById } from './list-helpers';
import { SectionIntroVisibilityRow } from './shared-parts';
import type { SectionBodyProps } from './types';

export function LifePhilosophySection({
  profile,
  design,
  ensureSectionInOrderAndSave,
  toggleSectionVisibility,
}: SectionBodyProps) {
  const { t } = useI18n();
  const lifePhilosophy = profile.lifePhilosophy ?? { quote: '', author: '' };

  return (
    <div className="space-y-3">
      <SectionIntroVisibilityRow
        subtitle={t('editor.lifePhilosophySubtitle')}
        isHidden={design.hiddenSections.includes('lifePhilosophy')}
        onToggle={() => toggleSectionVisibility('lifePhilosophy')}
      />
      <Textarea
        label={t('editor.philosophyQuoteLabel')}
        rows={3}
        value={lifePhilosophy.quote}
        onChange={(e) =>
          ensureSectionInOrderAndSave('lifePhilosophy', {
            ...profile,
            lifePhilosophy: { ...lifePhilosophy, quote: e.target.value },
          })
        }
      />
      <Input
        label={t('editor.philosophyAuthorLabel')}
        value={lifePhilosophy.author}
        onChange={(e) =>
          ensureSectionInOrderAndSave('lifePhilosophy', {
            ...profile,
            lifePhilosophy: { ...lifePhilosophy, author: e.target.value },
          })
        }
      />
    </div>
  );
}

export function InterestsSection({
  profile,
  design,
  onProfileChange,
  ensureSectionInOrderAndSave,
  toggleSectionVisibility,
  interestInput,
  onInterestInputChange,
}: SectionBodyProps) {
  const { t } = useI18n();
  const interests = profile.interests ?? [];

  const addInterest = () => {
    const trimmed = interestInput.trim();
    if (!trimmed) return;
    ensureSectionInOrderAndSave('interests', {
      ...profile,
      interests: [...interests, { id: createClientId(), label: trimmed }],
    });
    onInterestInputChange('');
  };

  return (
    <div className="space-y-3">
      <SectionIntroVisibilityRow
        subtitle={t('editor.interestsSubtitle')}
        isHidden={design.hiddenSections.includes('interests')}
        onToggle={() => toggleSectionVisibility('interests')}
      />

      <div className="flex items-end gap-2">
        <div className="flex-1 min-w-0">
          <Input
            label={t('editor.interestsTitle')}
            placeholder={t('editor.interestsPlaceholder')}
            value={interestInput}
            onChange={(e) => onInterestInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addInterest();
              }
            }}
          />
        </div>
        <Button variant="outline" size="sm" onClick={addInterest}>
          {t('editor.addInterest')}
        </Button>
      </div>

      {interests.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {interests.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-tray)] pl-2.5 pr-1 py-1 text-[12px] font-medium text-[var(--ink-primary)]"
            >
              <span>{item.label}</span>
              <button
                type="button"
                aria-label={`${t('common.remove')} ${item.label}`}
                onClick={() =>
                  onProfileChange({
                    ...profile,
                    interests: removeById(interests, item.id),
                  })
                }
                className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-tile)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
