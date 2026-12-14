import { Plus } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { KeyAchievementItem } from '@/types';
import { createClientId } from '../types/sections';
import { removeById, updateById } from './list-helpers';
import { ListItemCardHeader, SectionIntroVisibilityRow } from './shared-parts';
import type { SectionBodyProps } from './types';

export function KeyAchievementsSection({
  profile,
  design,
  onProfileChange,
  ensureSectionInOrderAndSave,
  toggleSectionVisibility,
}: SectionBodyProps) {
  const { t } = useI18n();
  const keyAchievements = profile.keyAchievements ?? [];

  const patchAchievement = (id: string, patch: Partial<KeyAchievementItem>) => {
    onProfileChange({
      ...profile,
      keyAchievements: updateById(keyAchievements, id, patch),
    });
  };

  return (
    <div className="space-y-3">
      <SectionIntroVisibilityRow
        subtitle={t('editor.keyAchievementsSubtitle')}
        isHidden={design.hiddenSections.includes('keyAchievements')}
        onToggle={() => toggleSectionVisibility('keyAchievements')}
      />

      {keyAchievements.length === 0 ? (
        <p className="text-[12.5px] text-[var(--ink-muted)]">
          {t('editor.keyAchievementsEmpty')}
        </p>
      ) : (
        keyAchievements.map((ach) => (
          <div
            key={ach.id}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5"
          >
            <ListItemCardHeader
              title={ach.title || t('editor.achievementTitleLabel')}
              onRemove={() =>
                onProfileChange({
                  ...profile,
                  keyAchievements: removeById(keyAchievements, ach.id),
                })
              }
              removeLabel={t('common.delete')}
            />
            <Input
              label={t('editor.achievementTitleLabel')}
              value={ach.title}
              onChange={(e) => patchAchievement(ach.id, { title: e.target.value })}
            />
            <div className="grid grid-cols-1 @[440px]:grid-cols-2 gap-2">
              <Input
                label={t('editor.achievementMetricLabel')}
                value={ach.metric}
                onChange={(e) => patchAchievement(ach.id, { metric: e.target.value })}
              />
              <Select
                label={t('editor.iconLabel')}
                value={ach.icon}
                onChange={(e) =>
                  patchAchievement(ach.id, {
                    icon: e.target.value as KeyAchievementItem['icon'],
                  })
                }
                options={[
                  { value: 'trophy', label: t('editor.iconTrophy') },
                  { value: 'target', label: t('editor.iconTarget') },
                  { value: 'zap', label: t('editor.iconZap') },
                  { value: 'trending', label: t('editor.iconTrending') },
                  { value: 'award', label: t('editor.iconAward') },
                  { value: 'star', label: t('editor.iconStar') },
                ]}
              />
            </div>
            <Textarea
              label={t('editor.achievementDescLabel')}
              rows={2}
              value={ach.description}
              onChange={(e) => patchAchievement(ach.id, { description: e.target.value })}
            />
          </div>
        ))
      )}

      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          ensureSectionInOrderAndSave('keyAchievements', {
            ...profile,
            keyAchievements: [
              ...keyAchievements,
              {
                id: createClientId(),
                title: '',
                metric: '',
                description: '',
                icon: 'trophy',
                sourceRefs: [],
              },
            ],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addAchievement')}
      </Button>
    </div>
  );
}
