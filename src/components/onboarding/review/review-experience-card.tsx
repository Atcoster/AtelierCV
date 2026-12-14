import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Select, Textarea } from '@/components/ui';
import { formatTenureLabel } from '@/components/profile/coach-target-jump';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, WorkExperienceItem, WorkMode } from '@/types';
import { createEmptyWorkExperience, removeById, updateById } from '../profile-item-helpers';

export interface ReviewExperienceCardProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
  registerSectionRef: (key: string, el: HTMLDivElement | null) => void;
}

export function ReviewExperienceCard({
  profile,
  onChange,
  registerSectionRef,
}: ReviewExperienceCardProps) {
  const { t } = useI18n();
  const updateRole = (id: string, patch: Partial<WorkExperienceItem>) =>
    onChange({ ...profile, workExperience: updateById(profile.workExperience, id, patch) });

  return (
    <div ref={(el) => registerSectionRef('experience', el)}>
      <Card surface="tile" padding="md" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('profile.workExperience')} ({profile.workExperience.length})
          </h4>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...profile,
                workExperience: [...profile.workExperience, createEmptyWorkExperience()],
              })
            }
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            {t('create.addRole')}
          </Button>
        </div>

        {profile.workExperience.length === 0 ? (
          <p className="text-[13px] text-[var(--ink-muted)]">{t('create.noRolesExtracted')}</p>
        ) : (
          <div className="space-y-4">
            {profile.workExperience.map((role) => {
              const tenureLabel = formatTenureLabel(
                role.startDate,
                role.endDate,
                role.isCurrent,
                t,
              );
              return (
                <div
                  key={role.id}
                  data-coach-target={role.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                        {role.role || t('create.untitledRole')}{' '}
                        {role.company ? `— ${role.company}` : ''}
                      </span>
                      {tenureLabel && (
                        <Badge tone="neutral" className="font-mono-tabular tabular-nums">
                          {tenureLabel}
                        </Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onChange({
                          ...profile,
                          workExperience: removeById(profile.workExperience, role.id),
                        })
                      }
                      aria-label={t('create.removeExperienceAria')}
                    >
                      <Trash2
                        className="h-4 w-4 text-[var(--semantic-danger)]"
                        aria-hidden="true"
                      />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label={t('profile.fieldRoleTitle')}
                      value={role.role}
                      onChange={(e) => updateRole(role.id, { role: e.target.value })}
                    />
                    <Input
                      label={t('profile.fieldCompany')}
                      value={role.company}
                      onChange={(e) => updateRole(role.id, { company: e.target.value })}
                    />
                    <Input
                      label={t('profile.fieldStartDate')}
                      placeholder={t('profile.placeholderDateYm')}
                      value={role.startDate}
                      onChange={(e) => updateRole(role.id, { startDate: e.target.value })}
                    />
                    <Input
                      label={t('profile.fieldEndDate')}
                      placeholder={t('profile.placeholderEndDate')}
                      value={role.isCurrent ? t('common.present') : role.endDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        const normalized = val.trim().toLowerCase();
                        const isPresent =
                          normalized === 'present' ||
                          normalized === t('common.present').toLowerCase();
                        updateRole(role.id, {
                          endDate: isPresent ? 'Present' : val,
                          isCurrent: isPresent,
                        });
                      }}
                    />
                    <Input
                      label={t('profile.fieldLocation')}
                      placeholder={t('profile.placeholderCityCountry')}
                      value={role.location}
                      onChange={(e) => updateRole(role.id, { location: e.target.value })}
                    />
                    <Select
                      label={t('profile.fieldWorkMode')}
                      value={role.workMode ?? ''}
                      onChange={(e) =>
                        updateRole(role.id, { workMode: e.target.value as WorkMode })
                      }
                      options={[
                        { value: '', label: t('profile.workModeUnspecified') },
                        { value: 'remote', label: t('profile.workModeRemote') },
                        { value: 'hybrid', label: t('profile.workModeHybrid') },
                        { value: 'onsite', label: t('profile.workModeOnsite') },
                      ]}
                    />
                    <Input
                      label={t('profile.fieldTechnologies')}
                      placeholder="TypeScript, React, PostgreSQL"
                      value={role.technologies.join(', ')}
                      onChange={(e) =>
                        updateRole(role.id, {
                          technologies: e.target.value
                            .split(',')
                            .map((item) => item.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </div>
                  <Textarea
                    label={t('create.highlightsMetricsLabel')}
                    rows={3}
                    value={role.highlights.join('\n')}
                    onChange={(e) =>
                      updateRole(role.id, { highlights: e.target.value.split('\n') })
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
