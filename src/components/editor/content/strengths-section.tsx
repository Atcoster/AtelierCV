import { Plus } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { StrengthItem } from '@/types';
import { createClientId } from '../types/sections';
import { removeById, updateById } from './list-helpers';
import { ListItemCardHeader, SectionIntroVisibilityRow } from './shared-parts';
import type { SectionBodyProps } from './types';

export function StrengthsSection({
  profile,
  design,
  onProfileChange,
  ensureSectionInOrderAndSave,
  toggleSectionVisibility,
}: SectionBodyProps) {
  const { t } = useI18n();
  const strengths = profile.strengths ?? [];

  const patchStrength = (id: string, patch: Partial<StrengthItem>) => {
    onProfileChange({
      ...profile,
      strengths: updateById(strengths, id, patch),
    });
  };

  return (
    <div className="space-y-3">
      <SectionIntroVisibilityRow
        subtitle={t('editor.strengthsSubtitle')}
        isHidden={design.hiddenSections.includes('strengths')}
        onToggle={() => toggleSectionVisibility('strengths')}
      />

      {strengths.length === 0 ? (
        <p className="text-[12.5px] text-[var(--ink-muted)]">
          {t('editor.strengthsEmpty')}
        </p>
      ) : (
        strengths.map((str) => (
          <div
            key={str.id}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5"
          >
            <ListItemCardHeader
              title={str.title || t('editor.strengthTitleLabel')}
              onRemove={() =>
                onProfileChange({
                  ...profile,
                  strengths: removeById(strengths, str.id),
                })
              }
              removeLabel={t('common.delete')}
            />
            <div className="grid grid-cols-1 @[440px]:grid-cols-2 gap-2">
              <Input
                label={t('editor.strengthTitleLabel')}
                value={str.title}
                onChange={(e) => patchStrength(str.id, { title: e.target.value })}
              />
              <Select
                label={t('editor.iconLabel')}
                value={str.icon}
                onChange={(e) =>
                  patchStrength(str.id, {
                    icon: e.target.value as StrengthItem['icon'],
                  })
                }
                options={[
                  { value: 'compass', label: t('editor.iconCompass') },
                  { value: 'layers', label: t('editor.iconLayers') },
                  { value: 'users', label: t('editor.iconUsers') },
                  { value: 'sparkles', label: t('editor.iconSparkles') },
                  { value: 'shield', label: t('editor.iconShield') },
                  { value: 'flame', label: t('editor.iconFlame') },
                ]}
              />
            </div>
            <Textarea
              label={t('editor.strengthDescLabel')}
              rows={2}
              value={str.description}
              onChange={(e) => patchStrength(str.id, { description: e.target.value })}
            />
          </div>
        ))
      )}

      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          ensureSectionInOrderAndSave('strengths', {
            ...profile,
            strengths: [
              ...strengths,
              {
                id: createClientId(),
                title: '',
                description: '',
                icon: 'sparkles',
                sourceRefs: [],
              },
            ],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addStrength')}
      </Button>
    </div>
  );
}
