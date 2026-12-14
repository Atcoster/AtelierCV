import type { CareerProfile, RecommendationItem } from '@/types';
import { Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileEntryHeader, ProfileSectionCard } from './profile-entry-card';
import { createBlankRecommendation } from './section-factories';
import { updateItemById, type PendingRemoveState } from './section-helpers';

export interface RecommendationsSectionProps {
  recommendations: RecommendationItem[];
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onRequestRemove: (target: PendingRemoveState<'volunteer' | 'recommendation' | 'additional'>) => void;
}

export function RecommendationsSection({
  recommendations,
  onChange,
  onRequestRemove,
}: RecommendationsSectionProps) {
  const { t } = useI18n();

  const updateRec = (id: string, patch: Partial<RecommendationItem>) => {
    onChange((prev) => ({
      ...prev,
      recommendations: updateItemById(prev.recommendations, id, patch),
    }));
  };

  const addRecommendation = () => {
    const fresh = createBlankRecommendation();
    onChange((prev) => ({ ...prev, recommendations: [...prev.recommendations, fresh] }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.recommendations')} (${recommendations.length})`}
      description={t('profile.recommendationsDesc')}
      addLabel={t('profile.addEntry')}
      onAdd={addRecommendation}
    >
      {recommendations.map((rec) => (
        <div
          key={rec.id}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3"
        >
          <ProfileEntryHeader
            title={rec.authorName || t('profile.newRecommendation')}
            removeAriaLabel={t('profile.removeRecommendationAria')}
            onRemove={() =>
              onRequestRemove({
                type: 'recommendation',
                id: rec.id,
                label: rec.authorName || t('profile.thisRecommendation'),
              })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label={t('profile.fieldAuthorName')}
              value={rec.authorName}
              onChange={(e) => updateRec(rec.id, { authorName: e.target.value })}
            />
            <Input
              label={t('profile.fieldTitle')}
              value={rec.authorTitle}
              onChange={(e) => updateRec(rec.id, { authorTitle: e.target.value })}
            />
            <Input
              label={t('profile.fieldCompany')}
              value={rec.authorCompany}
              onChange={(e) => updateRec(rec.id, { authorCompany: e.target.value })}
            />
          </div>
          <Textarea
            label={t('profile.fieldQuote')}
            rows={2}
            value={rec.quote}
            onChange={(e) => updateRec(rec.id, { quote: e.target.value })}
          />
        </div>
      ))}
    </ProfileSectionCard>
  );
}
