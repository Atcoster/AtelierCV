import type { CareerProfile } from '@/types';
import { ReviewProjectsCard } from './review/review-projects-card';
import {
  ReviewCertificationsCard,
  ReviewLanguagesCard,
} from './review/review-certifications-languages-cards';
import { ReviewAdditionalCard } from './review/review-additional-card';

export interface DiagnosticReviewExtraSectionsProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
  registerSectionRef: (key: string, el: HTMLDivElement | null) => void;
}

export function DiagnosticReviewExtraSections({
  profile,
  onChange,
  registerSectionRef,
}: DiagnosticReviewExtraSectionsProps) {
  return (
    <>
      <ReviewProjectsCard
        profile={profile}
        onChange={onChange}
        registerSectionRef={registerSectionRef}
      />
      <ReviewCertificationsCard
        profile={profile}
        onChange={onChange}
        registerSectionRef={registerSectionRef}
      />
      <ReviewLanguagesCard
        profile={profile}
        onChange={onChange}
        registerSectionRef={registerSectionRef}
      />
      <ReviewAdditionalCard
        profile={profile}
        onChange={onChange}
        registerSectionRef={registerSectionRef}
      />
    </>
  );
}
