import * as React from 'react';
import { ArrowLeft, ArrowRight, Check, SkipForward } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import type { CareerProfile } from '@/types';
import { useI18n } from '@/lib/i18n';
import { WIZARD_SECTIONS } from './types';
import { WIZARD_SECTION_KEYS } from './wizard/wizard-helpers';
import { WizardNavigation } from './wizard/wizard-navigation';
import {
  WizardHeadlineSection,
  WizardPersonalSection,
  WizardSummarySection,
} from './wizard/wizard-basics-sections';
import { WizardWorkExperienceSection } from './wizard/wizard-experience-section';
import {
  WizardCertificationsSection,
  WizardEducationSection,
} from './wizard/wizard-education-cert-sections';
import {
  WizardLanguagesSection,
  WizardSkillsSection,
} from './wizard/wizard-skills-lang-sections';
import { WizardProjectsSection } from './wizard/wizard-projects-section';
import { WizardAdditionalSection } from './wizard/wizard-additional-section';

export interface ScratchWizardProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
  onComplete: () => void;
  onSaveForLater: () => Promise<void>;
  savingForLater?: boolean;
  onBackToSources: () => void;
}

export function ScratchWizard({
  profile,
  onChange,
  onComplete,
  onSaveForLater,
  savingForLater = false,
  onBackToSources,
}: ScratchWizardProps) {
  const { t } = useI18n();
  const [stepIndex, setStepIndex] = React.useState(0);
  const [, setSkippedSteps] = React.useState<Record<string, boolean>>({});
  const [validationError, setValidationError] = React.useState<string | null>(null);

  const currentSection = WIZARD_SECTIONS[stepIndex] ?? WIZARD_SECTIONS[0]!;
  const getSectionTitle = (id: string, fallback: string) =>
    WIZARD_SECTION_KEYS[id] ? t(WIZARD_SECTION_KEYS[id].title) : fallback;
  const getSectionSubtitle = (id: string, fallback: string) =>
    WIZARD_SECTION_KEYS[id] ? t(WIZARD_SECTION_KEYS[id].subtitle) : fallback;

  const updatePersonal = (patch: Partial<CareerProfile['personalDetails']>) => {
    onChange({
      ...profile,
      personalDetails: { ...profile.personalDetails, ...patch },
    });
    if (validationError) setValidationError(null);
  };

  const handleNext = () => {
    if (currentSection.id === 'personalDetails' && !profile.personalDetails.fullName.trim()) {
      setValidationError(t('create.wizardNameRequired'));
      return;
    }
    setValidationError(null);
    if (stepIndex < WIZARD_SECTIONS.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    setValidationError(null);
    setSkippedSteps((prev) => ({ ...prev, [currentSection.id]: true }));
    if (stepIndex < WIZARD_SECTIONS.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      onComplete();
    }
  };

  const handleFinishWizard = () => {
    if (!profile.personalDetails.fullName.trim()) {
      setStepIndex(0);
      setValidationError(t('create.wizardNameRequired'));
      return;
    }
    setValidationError(null);
    onComplete();
  };

  return (
    <div className="space-y-6">
      <WizardNavigation
        stepIndex={stepIndex}
        currentSection={currentSection}
        savingForLater={savingForLater}
        getSectionTitle={getSectionTitle}
        onBackToSources={onBackToSources}
        onSaveForLater={onSaveForLater}
        onComplete={handleFinishWizard}
      />

      <Card surface="tile" padding="lg" className="space-y-5">
        <div>
          <h4 className="font-display text-[22px] font-semibold text-[var(--ink-primary)]">
            {getSectionTitle(currentSection.id, currentSection.title)}
          </h4>
          <p className="mt-1 text-[14px] text-[var(--ink-secondary)]">
            {getSectionSubtitle(currentSection.id, currentSection.subtitle)}
          </p>
        </div>

        {validationError && (
          <div
            role="alert"
            className="rounded-lg border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] px-3.5 py-2.5 text-[13px] text-[var(--ink-primary)]"
          >
            {validationError}
          </div>
        )}

        {currentSection.id === 'personalDetails' && (
          <WizardPersonalSection personalDetails={profile.personalDetails} onUpdate={updatePersonal} />
        )}
        {currentSection.id === 'headline' && (
          <WizardHeadlineSection
            headline={profile.headline}
            onChange={(headline) => onChange({ ...profile, headline })}
          />
        )}
        {currentSection.id === 'summary' && (
          <WizardSummarySection
            summary={profile.summary}
            onChange={(summary) => onChange({ ...profile, summary })}
          />
        )}
        {currentSection.id === 'workExperience' && (
          <WizardWorkExperienceSection profile={profile} onChange={onChange} />
        )}
        {currentSection.id === 'education' && (
          <WizardEducationSection profile={profile} onChange={onChange} />
        )}
        {currentSection.id === 'skills' && (
          <WizardSkillsSection profile={profile} onChange={onChange} />
        )}
        {currentSection.id === 'certifications' && (
          <WizardCertificationsSection profile={profile} onChange={onChange} />
        )}
        {currentSection.id === 'languages' && (
          <WizardLanguagesSection profile={profile} onChange={onChange} />
        )}
        {currentSection.id === 'projects' && (
          <WizardProjectsSection profile={profile} onChange={onChange} />
        )}
        {currentSection.id === 'additionalSections' && (
          <WizardAdditionalSection profile={profile} onChange={onChange} />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]">
          <Button
            variant="outline"
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            disabled={stepIndex === 0}
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            {t('common.back')}
          </Button>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="ghost"
              onClick={handleSkip}
              leftIcon={<SkipForward className="h-4 w-4" aria-hidden="true" />}
            >
              {t('create.skipForNow')}
            </Button>
            <Button
              variant="primary"
              onClick={handleNext}
              rightIcon={
                stepIndex === WIZARD_SECTIONS.length - 1 ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {stepIndex === WIZARD_SECTIONS.length - 1
                ? t('common.continue')
                : `${t('common.save')} & ${t('common.next')}`}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
