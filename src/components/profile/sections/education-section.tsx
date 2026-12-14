import type { CareerProfile, EducationItem } from '@/types';
import { Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileEntryHeader, ProfileSectionCard } from './profile-entry-card';
import { createBlankEducation } from './section-factories';
import { updateItemById, type PendingRemoveState } from './section-helpers';

export interface EducationSectionProps {
  education: EducationItem[];
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onRequestRemove: (target: PendingRemoveState<'education' | 'skill'>) => void;
}

export function EducationSection({
  education,
  onChange,
  onRequestRemove,
}: EducationSectionProps) {
  const { t } = useI18n();

  const updateEdu = (id: string, patch: Partial<EducationItem>) => {
    onChange((prev) => ({
      ...prev,
      education: updateItemById(prev.education, id, patch),
    }));
  };

  const addEducation = () => {
    const fresh = createBlankEducation();
    onChange((prev) => ({ ...prev, education: [...prev.education, fresh] }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.education')} (${education.length})`}
      description={t('profile.educationDesc')}
      addLabel={t('profile.addEntry')}
      onAdd={addEducation}
    >
      {education.length === 0 ? (
        <p className="text-[13px] text-[var(--ink-muted)]">{t('profile.noEducationYet')}</p>
      ) : (
        <div className="space-y-4">
          {education.map((edu) => (
            <div
              key={edu.id}
              data-coach-target={edu.id}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3"
            >
              <ProfileEntryHeader
                title={`${edu.degree || t('profile.defaultDegreeTitle')}${edu.institution ? ` · ${edu.institution}` : ''}`}
                removeAriaLabel={t('profile.removeEducationAria')}
                onRemove={() =>
                  onRequestRemove({
                    type: 'education',
                    id: edu.id,
                    label:
                      [edu.degree, edu.institution].filter(Boolean).join(' · ') ||
                      t('profile.thisEducationEntry'),
                  })
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={t('profile.fieldInstitution')}
                  value={edu.institution}
                  onChange={(e) => updateEdu(edu.id, { institution: e.target.value })}
                />
                <Input
                  label={t('profile.fieldDegree')}
                  value={edu.degree}
                  onChange={(e) => updateEdu(edu.id, { degree: e.target.value })}
                />
                <Input
                  label={t('profile.fieldFieldOfStudy')}
                  value={edu.fieldOfStudy}
                  onChange={(e) => updateEdu(edu.id, { fieldOfStudy: e.target.value })}
                />
                <Input
                  label={t('profile.fieldLocation')}
                  value={edu.location}
                  onChange={(e) => updateEdu(edu.id, { location: e.target.value })}
                />
                <Input
                  label={t('profile.fieldStartDate')}
                  value={edu.startDate}
                  onChange={(e) => updateEdu(edu.id, { startDate: e.target.value })}
                  placeholder="2014-09"
                />
                <Input
                  label={t('profile.fieldEndDate')}
                  value={edu.endDate}
                  onChange={(e) => updateEdu(edu.id, { endDate: e.target.value })}
                  placeholder="2016-11"
                />
                <Input
                  label={t('profile.fieldGradeGpa')}
                  value={edu.gpaOrGrade}
                  onChange={(e) => updateEdu(edu.id, { gpaOrGrade: e.target.value })}
                />
                <Input
                  label={t('profile.fieldHonors')}
                  value={edu.honors}
                  onChange={(e) => updateEdu(edu.id, { honors: e.target.value })}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </ProfileSectionCard>
  );
}
