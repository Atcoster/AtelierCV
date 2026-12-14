import * as React from 'react';
import { ConfirmDialog } from '@/components/ui';
import type { CareerProfile, DiagnosticSeverity } from '@/types';
import { useI18n } from '@/lib/i18n';
import { computeProfileCompletion } from '@/components/dashboard/formatters';
import { SmartProfileCoach } from '@/components/profile/smart-profile-coach';
import type { SmartCoachTab } from '@/components/profile/smart-coach-utils';
import { UnassignedInbox } from '@/components/profile/unassigned-inbox';
import { highlightAndFocusCoachTarget } from '@/components/profile/coach-target-jump';
import type { ImportReviewMeta } from './types';
import { DiagnosticReviewExtraSections } from './diagnostic-review-extra-sections';
import { ReviewHeaderBanners } from './review/review-header-banners';
import { ReviewPersonalSummaryCards } from './review/review-personal-summary-cards';
import { ReviewExperienceCard } from './review/review-experience-card';
import {
  ReviewEducationCard,
  ReviewSkillsCard,
} from './review/review-education-skills-cards';
import { DiagnosticFindingsPanel } from './review/diagnostic-findings-panel';

export interface DiagnosticReviewStepProps {
  profile: CareerProfile;
  meta: ImportReviewMeta;
  onChange: (next: CareerProfile) => void;
  onSaveAndContinue: () => Promise<void>;
  onBack: () => void;
  onCombineSource?: () => void;
  saving?: boolean;
  saveError?: string | null;
  isDirty?: boolean;
}

export function DiagnosticReviewStep({
  profile,
  meta,
  onChange,
  onSaveAndContinue,
  onBack,
  onCombineSource,
  saving = false,
  saveError = null,
  isDirty = false,
}: DiagnosticReviewStepProps) {
  const { t } = useI18n();
  const [resolvedIds, setResolvedIds] = React.useState<Record<string, boolean>>({});
  const [confirmBackOpen, setConfirmBackOpen] = React.useState(false);
  const [severityFilter, setSeverityFilter] = React.useState<'all' | DiagnosticSeverity>('all');

  const sectionRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const registerSectionRef = React.useCallback((key: string, el: HTMLDivElement | null) => {
    sectionRefs.current[key] = el;
  }, []);

  const profileRef = React.useRef(profile);
  profileRef.current = profile;

  const handleCoachChangeProfile = React.useCallback(
    (updater: (prev: CareerProfile) => CareerProfile) => {
      onChange(updater(profileRef.current));
    },
    [onChange],
  );

  const scrollToSection = (sectionKey: string) => {
    const normalized = sectionKey.toLowerCase();
    const targetKey = Object.keys(sectionRefs.current).find((k) =>
      normalized.includes(k.toLowerCase()),
    );
    const el = targetKey ? sectionRefs.current[targetKey] : null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCoachJump = React.useCallback((tab: SmartCoachTab, targetId: string) => {
    window.setTimeout(() => {
      const hasTarget = Array.from(document.querySelectorAll<HTMLElement>('[data-coach-target]')).some(
        (node) => node.dataset.coachTarget === targetId,
      );
      if (hasTarget) {
        highlightAndFocusCoachTarget(targetId);
        return;
      }
      const fallback = sectionRefs.current[targetId] ?? sectionRefs.current[tab];
      fallback?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
  }, []);

  const diagnostics = meta.diagnostics.length > 0 ? meta.diagnostics : profile.diagnostics;

  return (
    <div className="space-y-4">
      <ReviewHeaderBanners
        profile={profile}
        meta={meta}
        saveError={saveError}
        onBackClick={() => {
          if (isDirty) {
            setConfirmBackOpen(true);
          } else {
            onBack();
          }
        }}
        onCombineSource={onCombineSource}
        onRetrySave={() => void onSaveAndContinue()}
      />

      <SmartProfileCoach
        profile={profile}
        displayedScore={computeProfileCompletion(profile)}
        onChangeProfile={handleCoachChangeProfile}
        onJumpToTarget={handleCoachJump}
        compactHeader
        defaultExpanded
      />

      <UnassignedInbox profile={profile} onChangeProfile={handleCoachChangeProfile} />

      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.9fr] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          <ReviewPersonalSummaryCards
            profile={profile}
            onChange={onChange}
            registerSectionRef={registerSectionRef}
          />
          <ReviewExperienceCard
            profile={profile}
            onChange={onChange}
            registerSectionRef={registerSectionRef}
          />
          <ReviewEducationCard
            profile={profile}
            onChange={onChange}
            registerSectionRef={registerSectionRef}
          />
          <ReviewSkillsCard
            profile={profile}
            onChange={onChange}
            registerSectionRef={registerSectionRef}
          />
          <DiagnosticReviewExtraSections
            profile={profile}
            onChange={onChange}
            registerSectionRef={registerSectionRef}
          />
        </div>

        <DiagnosticFindingsPanel
          diagnostics={diagnostics}
          resolvedIds={resolvedIds}
          severityFilter={severityFilter}
          saving={saving}
          onSeverityFilterChange={setSeverityFilter}
          onToggleResolved={(id) =>
            setResolvedIds((prev) => ({ ...prev, [id]: !prev[id] }))
          }
          onJumpToSection={scrollToSection}
          onSaveAndContinue={() => void onSaveAndContinue()}
        />
      </div>

      <ConfirmDialog
        open={confirmBackOpen}
        onClose={() => setConfirmBackOpen(false)}
        onConfirm={() => {
          setConfirmBackOpen(false);
          onBack();
        }}
        title={t('create.discardEditsTitle')}
        description={t('create.discardEditsDesc')}
        confirmLabel={t('create.discardAndBack')}
        destructive
      />
    </div>
  );
}
