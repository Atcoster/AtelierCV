import { Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';

export interface WizardPersonalSectionProps {
  personalDetails: CareerProfile['personalDetails'];
  onUpdate: (patch: Partial<CareerProfile['personalDetails']>) => void;
}

export function WizardPersonalSection({
  personalDetails,
  onUpdate,
}: WizardPersonalSectionProps) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Input
        label={t('profile.fieldFullName')}
        placeholder={t('create.wizardNamePlaceholder')}
        value={personalDetails.fullName}
        onChange={(e) => onUpdate({ fullName: e.target.value })}
      />
      <Input
        label={t('profile.fieldEmail')}
        type="email"
        placeholder={t('create.wizardEmailPlaceholder')}
        value={personalDetails.email}
        onChange={(e) => onUpdate({ email: e.target.value })}
      />
      <Input
        label={t('profile.fieldPhone')}
        placeholder={t('create.wizardPhonePlaceholder')}
        value={personalDetails.phone}
        onChange={(e) => onUpdate({ phone: e.target.value })}
      />
      <Input
        label={t('profile.fieldLocation')}
        placeholder={t('create.wizardLocationPlaceholder')}
        value={personalDetails.location}
        onChange={(e) => onUpdate({ location: e.target.value })}
      />
      <Input
        label={t('profile.fieldLinkedinUrl')}
        placeholder="https://www.linkedin.com/in/..."
        value={personalDetails.linkedinUrl}
        onChange={(e) => onUpdate({ linkedinUrl: e.target.value })}
      />
      <Input
        label={t('profile.fieldWebsitePortfolio')}
        placeholder="https://..."
        value={personalDetails.website}
        onChange={(e) => onUpdate({ website: e.target.value })}
      />
    </div>
  );
}

export interface WizardHeadlineSectionProps {
  headline: string;
  onChange: (value: string) => void;
}

export function WizardHeadlineSection({ headline, onChange }: WizardHeadlineSectionProps) {
  const { t } = useI18n();
  return (
    <Input
      label={t('create.wizardHeadlineLabel')}
      placeholder={t('create.wizardHeadlinePlaceholder')}
      hint={t('create.wizardHeadlineHint')}
      value={headline}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export interface WizardSummarySectionProps {
  summary: string;
  onChange: (value: string) => void;
}

export function WizardSummarySection({ summary, onChange }: WizardSummarySectionProps) {
  const { t } = useI18n();
  return (
    <Textarea
      label={t('create.wizardSummaryLabel')}
      rows={5}
      placeholder={t('create.wizardSummaryPlaceholder')}
      hint={t('create.wizardSummaryHint')}
      value={summary}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
