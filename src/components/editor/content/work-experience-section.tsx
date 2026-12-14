import * as React from 'react';
import { Plus } from 'lucide-react';
import { formatTenureLabel } from '@/components/profile/coach-target-jump';
import { Badge, Button, Input, Select, Switch } from '@/components/ui';
import { buildOpeningVerbFrequency } from '@/lib/ats';
import { useI18n } from '@/lib/i18n';
import type { WorkExperienceItem, WorkMode } from '@/types';
import { createClientId } from '../types/sections';
import { moveItem, removeById, updateAtIndex, updateById } from './list-helpers';
import { HighlightsListEditor } from './highlights-list-editor';
import { ListItemCardHeader } from './shared-parts';
import type { SectionBodyProps } from './types';
import { useBulletAiRewrite } from './use-bullet-ai-rewrite';

export function WorkExperienceSection({ cvId, profile, onProfileChange }: SectionBodyProps) {
  const { t } = useI18n();
  const { rewritingKey, rewriteBullet } = useBulletAiRewrite(cvId);
  const verbFreq = React.useMemo(() => buildOpeningVerbFrequency(profile), [profile]);

  const patchRole = (id: string, patch: Partial<WorkExperienceItem>) => {
    onProfileChange({
      ...profile,
      workExperience: updateById(profile.workExperience, id, patch),
    });
  };

  return (
    <div className="space-y-3">
      {profile.workExperience.map((role, idx) => {
        const tenureLabel = formatTenureLabel(role.startDate, role.endDate, role.isCurrent, t);
        return (
          <div
            key={role.id}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5"
          >
            <ListItemCardHeader
              title={role.role || t('editor.roleNumber', { n: idx + 1 })}
              badge={
                tenureLabel ? (
                  <Badge tone="neutral" className="font-mono-tabular tabular-nums shrink-0">
                    {tenureLabel}
                  </Badge>
                ) : undefined
              }
              onMoveUp={() =>
                onProfileChange({
                  ...profile,
                  workExperience: moveItem(profile.workExperience, idx, idx - 1),
                })
              }
              onMoveDown={() =>
                onProfileChange({
                  ...profile,
                  workExperience: moveItem(profile.workExperience, idx, idx + 1),
                })
              }
              disableMoveUp={idx === 0}
              disableMoveDown={idx === profile.workExperience.length - 1}
              moveUpLabel={t('editor.moveRoleUp')}
              moveDownLabel={t('editor.moveRoleDown')}
              onRemove={() =>
                onProfileChange({
                  ...profile,
                  workExperience: removeById(profile.workExperience, role.id),
                })
              }
              removeLabel={t('editor.removeRole')}
            />

            <div className="grid grid-cols-1 @[440px]:grid-cols-2 gap-2.5">
              <Input
                label={t('editor.fieldJobTitle')}
                value={role.role}
                onChange={(e) => patchRole(role.id, { role: e.target.value })}
              />
              <Input
                label={t('editor.fieldCompany')}
                value={role.company}
                onChange={(e) => patchRole(role.id, { company: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 @[260px]:grid-cols-2 gap-2">
              <Input
                label={t('editor.fieldStart')}
                value={role.startDate}
                onChange={(e) => patchRole(role.id, { startDate: e.target.value })}
              />
              <Input
                label={t('editor.fieldEnd')}
                disabled={role.isCurrent}
                value={role.isCurrent ? t('common.present') : role.endDate}
                onChange={(e) => patchRole(role.id, { endDate: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 @[440px]:grid-cols-2 gap-2.5">
              <Input
                label={t('editor.fieldLocation')}
                value={role.location}
                onChange={(e) => patchRole(role.id, { location: e.target.value })}
              />
              <Select
                label={t('editor.fieldWorkMode')}
                value={role.workMode ?? ''}
                onChange={(e) => patchRole(role.id, { workMode: e.target.value as WorkMode })}
                options={[
                  { value: '', label: t('editor.workModeUnspecified') },
                  { value: 'remote', label: t('editor.workModeRemote') },
                  { value: 'hybrid', label: t('editor.workModeHybrid') },
                  { value: 'onsite', label: t('editor.workModeOnsite') },
                ]}
              />
            </div>

            <Switch
              checked={role.isCurrent}
              onCheckedChange={(checked) =>
                patchRole(role.id, {
                  isCurrent: checked,
                  endDate: checked ? 'Present' : '',
                })
              }
              label={t('editor.currentPosition')}
            />

            <HighlightsListEditor
              highlights={role.highlights}
              allowReorder
              verbFreq={verbFreq}
              rewritingIndex={
                rewritingKey?.startsWith(`${role.id}:`)
                  ? Number(rewritingKey.split(':')[1])
                  : null
              }
              onAiRewriteBullet={
                cvId
                  ? (bIdx, bulletText, action) =>
                      void rewriteBullet(
                        `${role.id}:${bIdx}`,
                        bulletText,
                        (rewritten) =>
                          patchRole(role.id, {
                            highlights: updateAtIndex(role.highlights, bIdx, rewritten),
                          }),
                        action,
                      )
                  : undefined
              }
              onChange={(highlights) => patchRole(role.id, { highlights })}
            />
          </div>
        );
      })}

      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          onProfileChange({
            ...profile,
            workExperience: [
              ...profile.workExperience,
              {
                id: createClientId(),
                company: '',
                role: '',
                location: '',
                workMode: '',
                employmentType: 'Full-time',
                startDate: '',
                endDate: '',
                isCurrent: false,
                summary: '',
                highlights: [''],
                technologies: [],
                metrics: [],
                sourceRefs: [{ sourceType: 'manual' }],
              },
            ],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addExperience')}
      </Button>
    </div>
  );
}
