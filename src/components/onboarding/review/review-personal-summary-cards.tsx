import { Badge, Card, Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';

export interface ReviewPersonalSummaryCardsProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
  registerSectionRef: (key: string, el: HTMLDivElement | null) => void;
}

export function ReviewPersonalSummaryCards({
  profile,
  onChange,
  registerSectionRef,
}: ReviewPersonalSummaryCardsProps) {
  const { t } = useI18n();
  const updatePersonal = (patch: Partial<CareerProfile['personalDetails']>) => {
    onChange({
      ...profile,
      personalDetails: { ...profile.personalDetails, ...patch },
    });
  };

  return (
    <>
      <div
        data-coach-target="personal"
        ref={(el) => registerSectionRef('personal', el)}
      >
        <Card surface="tile" padding="md" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
              {t('create.personalAndHeadlineTitle')}
            </h4>
            <Badge tone="neutral">{t('common.required')}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={t('profile.fieldFullName')}
              value={profile.personalDetails.fullName}
              onChange={(e) => updatePersonal({ fullName: e.target.value })}
            />
            <Input
              label={t('profile.fieldEmail')}
              type="email"
              value={profile.personalDetails.email}
              onChange={(e) => updatePersonal({ email: e.target.value })}
            />
            <Input
              label={t('profile.fieldPhone')}
              value={profile.personalDetails.phone}
              onChange={(e) => updatePersonal({ phone: e.target.value })}
            />
            <Input
              label={t('profile.fieldLocation')}
              value={profile.personalDetails.location}
              onChange={(e) => updatePersonal({ location: e.target.value })}
            />
          </div>
          <Input
            label={t('profile.fieldHeadline')}
            value={profile.headline}
            onChange={(e) => onChange({ ...profile, headline: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label={t('profile.fieldLinkedinUrl')}
              placeholder="https://www.linkedin.com/in/..."
              value={profile.personalDetails.linkedinUrl}
              onChange={(e) => updatePersonal({ linkedinUrl: e.target.value })}
            />
            <Input
              label={t('profile.fieldGithubUrl')}
              placeholder="https://github.com/..."
              value={profile.personalDetails.githubUrl}
              onChange={(e) => updatePersonal({ githubUrl: e.target.value })}
            />
            <Input
              label={t('profile.fieldWebsitePortfolio')}
              placeholder="https://..."
              value={profile.personalDetails.website}
              onChange={(e) => updatePersonal({ website: e.target.value })}
            />
          </div>
        </Card>
      </div>

      <div
        data-coach-target="summary"
        ref={(el) => registerSectionRef('summary', el)}
      >
        <Card surface="tile" padding="md" className="space-y-3">
          <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('profile.summary')}
          </h4>
          <Textarea
            rows={4}
            value={profile.summary}
            placeholder={t('create.summaryPlaceholder')}
            onChange={(e) => onChange({ ...profile, summary: e.target.value })}
          />
        </Card>
      </div>
    </>
  );
}
