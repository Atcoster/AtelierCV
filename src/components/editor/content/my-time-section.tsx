import { Plus } from 'lucide-react';
import { Badge, Button, Input, Slider } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { MyTimeSlice } from '@/types';
import { createClientId } from '../types/sections';
import { removeById, updateById } from './list-helpers';
import { ListItemCardHeader, SectionIntroVisibilityRow } from './shared-parts';
import type { SectionBodyProps } from './types';

function computeNormalizedSlices(myTime: MyTimeSlice[]): MyTimeSlice[] {
  const sum = myTime.reduce((acc, s) => acc + Math.max(1, Number(s.percentage) || 0), 0);
  const scaled = myTime.map((s) => ({
    ...s,
    percentage: Math.max(1, Math.round((Math.max(1, s.percentage) / sum) * 100)),
  }));
  const newSum = scaled.reduce((acc, s) => acc + s.percentage, 0);
  const diff = 100 - newSum;
  if (diff !== 0 && scaled.length > 0) {
    let bestIdx = 0;
    scaled.forEach((s, idx) => {
      if (s.percentage > scaled[bestIdx]!.percentage) bestIdx = idx;
    });
    scaled[bestIdx] = {
      ...scaled[bestIdx]!,
      percentage: Math.max(1, Math.min(100, scaled[bestIdx]!.percentage + diff)),
    };
  }
  return scaled;
}

export function MyTimeSection({
  profile,
  design,
  onProfileChange,
  ensureSectionInOrderAndSave,
  toggleSectionVisibility,
}: SectionBodyProps) {
  const { t } = useI18n();
  const myTime = profile.myTime ?? [];
  const myTimeTotal = myTime.reduce((sum, s) => sum + (Number(s.percentage) || 0), 0);

  const patchSlice = (id: string, patch: Partial<MyTimeSlice>) => {
    onProfileChange({
      ...profile,
      myTime: updateById(myTime, id, patch),
    });
  };

  return (
    <div className="space-y-3 @container">
      <SectionIntroVisibilityRow
        subtitle={t('editor.myTimeSubtitle')}
        isHidden={design.hiddenSections.includes('myTime')}
        onToggle={() => toggleSectionVisibility('myTime')}
      />

      {myTime.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-2">
          <Badge tone={myTimeTotal === 100 ? 'success' : 'warning'} className="tabular-nums">
            {t('editor.myTimeTotalPct', { total: myTimeTotal })}
          </Badge>
          {myTimeTotal !== 100 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onProfileChange({ ...profile, myTime: computeNormalizedSlices(myTime) })
              }
            >
              {t('editor.normalize100')}
            </Button>
          )}
        </div>
      )}

      {myTime.map((slice) => (
        <div
          key={slice.id}
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5"
        >
          <ListItemCardHeader
            titleNode={
              <Input
                label={t('editor.activityLabel')}
                value={slice.label}
                onChange={(e) => patchSlice(slice.id, { label: e.target.value })}
              />
            }
            onRemove={() =>
              onProfileChange({
                ...profile,
                myTime: removeById(myTime, slice.id),
              })
            }
            removeLabel={t('common.delete')}
          />

          <Slider
            label={t('editor.percentageLabel')}
            unit="%"
            min={1}
            max={100}
            step={1}
            value={slice.percentage}
            onChange={(val) => patchSlice(slice.id, { percentage: val })}
          />

          <div className="grid grid-cols-1 @[320px]:grid-cols-2 gap-2 items-end">
            <Input
              label={t('editor.percentageLabel')}
              type="number"
              min={1}
              max={100}
              value={slice.percentage}
              onChange={(e) => {
                const nextVal = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                patchSlice(slice.id, { percentage: nextVal });
              }}
            />
            <Input
              label={t('editor.colorOptionalLabel')}
              placeholder="#1B4332"
              value={slice.color}
              onChange={(e) => patchSlice(slice.id, { color: e.target.value })}
            />
          </div>
        </div>
      ))}

      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => {
          const nextSlice: MyTimeSlice = {
            id: createClientId(),
            label: '',
            percentage: myTime.length === 0 ? 40 : 25,
            color: '',
          };
          ensureSectionInOrderAndSave('myTime', {
            ...profile,
            myTime: [...myTime, nextSlice],
          });
        }}
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addSlice')}
      </Button>
    </div>
  );
}
