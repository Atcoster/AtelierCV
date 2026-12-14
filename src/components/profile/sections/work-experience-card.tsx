import type { WorkExperienceItem, WorkMode } from '@/types';
import { Input, Select, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { formatTenureLabel } from '../coach-target-jump';
import { ProfileEntryHeader } from './profile-entry-card';
import { parseCommaList } from './section-helpers';

export interface WorkExperienceCardProps {
  item: WorkExperienceItem;
  index: number;
  totalCount: number;
  onUpdate: (id: string, patch: Partial<WorkExperienceItem>) => void;
  onMove: (index: number, delta: -1 | 1) => void;
  onRequestRemove: (target: { id: string; label: string }) => void;
}

export function WorkExperienceCard({
  item,
  index,
  totalCount,
  onUpdate,
  onMove,
  onRequestRemove,
}: WorkExperienceCardProps) {
  const { t } = useI18n();
  const tenureLabel = formatTenureLabel(item.startDate, item.endDate, item.isCurrent, t);

  const headerTitle = item.company
    ? t('profile.roleAtCompany', {
        role: item.role || t('profile.untitledRole'),
        company: item.company,
      })
    : item.role || t('profile.untitledRole');

  const removeLabel =
    item.role && item.company
      ? t('profile.roleAtCompany', { role: item.role, company: item.company })
      : item.role || item.company || t('profile.thisRole');

  return (
    <div
      data-coach-target={item.id}
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-4"
    >
      <ProfileEntryHeader
        badgeLabel={t('profile.roleBadge', { n: index + 1 })}
        title={headerTitle}
        secondaryBadgeLabel={tenureLabel}
        moveUpAriaLabel={t('profile.moveRoleUpAria')}
        moveDownAriaLabel={t('profile.moveRoleDownAria')}
        removeAriaLabel={t('profile.removeRoleAria')}
        canMoveUp={index > 0}
        canMoveDown={index < totalCount - 1}
        onMoveUp={() => onMove(index, -1)}
        onMoveDown={() => onMove(index, 1)}
        onRemove={() => onRequestRemove({ id: item.id, label: removeLabel })}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label={t('profile.fieldRoleTitle')}
          value={item.role}
          onChange={(e) => onUpdate(item.id, { role: e.target.value })}
          placeholder={t('profile.placeholderRoleTitle')}
        />
        <Input
          label={t('profile.fieldCompany')}
          value={item.company}
          onChange={(e) => onUpdate(item.id, { company: e.target.value })}
          placeholder={t('profile.placeholderCompany')}
        />
        <Input
          label={t('profile.fieldLocation')}
          value={item.location}
          onChange={(e) => onUpdate(item.id, { location: e.target.value })}
          placeholder={t('profile.placeholderCityCountry')}
        />
        <Select
          label={t('profile.fieldWorkMode')}
          value={item.workMode ?? ''}
          onChange={(e) => onUpdate(item.id, { workMode: e.target.value as WorkMode })}
          options={[
            { value: '', label: t('profile.workModeUnspecified') },
            { value: 'remote', label: t('profile.workModeRemote') },
            { value: 'hybrid', label: t('profile.workModeHybrid') },
            { value: 'onsite', label: t('profile.workModeOnsite') },
          ]}
        />
        <Input
          label={t('profile.fieldEmploymentType')}
          value={item.employmentType}
          onChange={(e) => onUpdate(item.id, { employmentType: e.target.value })}
          placeholder={t('profile.placeholderEmploymentType')}
        />
        <Input
          label={t('profile.fieldStartDateYm')}
          value={item.startDate}
          onChange={(e) => onUpdate(item.id, { startDate: e.target.value })}
          placeholder="2022-04"
        />
        <Input
          label={t('profile.fieldEndDateYm')}
          value={item.isCurrent ? t('common.present') : item.endDate}
          onChange={(e) => {
            const val = e.target.value;
            const normalized = val.trim().toLowerCase();
            const isPresent =
              normalized === 'present' || normalized === t('common.present').toLowerCase();
            onUpdate(item.id, {
              endDate: isPresent ? 'Present' : val,
              isCurrent: isPresent,
            });
          }}
          placeholder={t('common.present')}
        />
      </div>

      <Textarea
        label={t('profile.fieldRoleScopeSummary')}
        rows={2}
        value={item.summary}
        onChange={(e) => onUpdate(item.id, { summary: e.target.value })}
      />

      <Textarea
        label={t('profile.fieldAchievementBullets')}
        rows={4}
        value={item.highlights.join('\n')}
        onChange={(e) => onUpdate(item.id, { highlights: e.target.value.split('\n') })}
        hint={t('profile.achievementBulletsHint')}
      />

      <Input
        label={t('profile.fieldTechnologiesTools')}
        value={item.technologies.join(', ')}
        onChange={(e) => onUpdate(item.id, { technologies: parseCommaList(e.target.value) })}
        placeholder="TypeScript, React, Vite, Playwright"
      />
    </div>
  );
}
