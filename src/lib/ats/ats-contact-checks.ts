import type { ATSCheckItem, CareerProfile, CVDesignConfig } from '@/types';
import { countWords } from './content-text-utils';

/** Runs ATS contact, headline, and summary presence checks (ATS checks 1–6). */
export function buildContactAndHeaderChecks(
  profile: CareerProfile,
  designConfig: CVDesignConfig,
  hidden: Set<string>,
): ATSCheckItem[] {
  const checks: ATSCheckItem[] = [];

  // 1. Contact email (+ full name)
  const hasName = Boolean(profile.personalDetails.fullName.trim());
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.personalDetails.email.trim());
  checks.push({
    id: 'ats-contact-email',
    category: 'completeness',
    tier: 'ats',
    status: hasName && hasEmail ? 'pass' : hasEmail ? 'warn' : 'fail',
    label: 'Contact email & name parseability',
    detail:
      hasName && hasEmail
        ? 'Full name and valid email address are present in structured contact metadata.'
        : 'Missing full name or valid email address in contact header.',
    recommendation:
      hasName && hasEmail
        ? undefined
        : 'Include your full name and a valid email address cleanly in the header.',
    issueSamples: [
      ...(!hasName ? ['Missing full name'] : []),
      ...(!hasEmail ? ['Missing or invalid email address'] : []),
    ],
  });

  // 2. Phone
  const hasPhone = profile.personalDetails.phone.trim().length >= 6;
  checks.push({
    id: 'ats-contact-phone',
    category: 'completeness',
    tier: 'ats',
    status: hasPhone ? 'pass' : 'warn',
    label: 'Phone number presence',
    detail: hasPhone
      ? 'Reachable phone number is present in header metadata.'
      : 'No phone number provided in contact header.',
    recommendation: hasPhone ? undefined : 'Add a direct phone number for recruiter callbacks.',
    issueSamples: hasPhone ? [] : ['Phone field is empty'],
  });

  // 3. Location
  const hasLocation = profile.personalDetails.location.trim().length >= 2;
  checks.push({
    id: 'ats-contact-location',
    category: 'completeness',
    tier: 'ats',
    status: hasLocation ? 'pass' : 'warn',
    label: 'City / region location',
    detail: hasLocation
      ? `Location metadata present (${profile.personalDetails.location.trim()}).`
      : 'No city/region specified in header metadata.',
    recommendation: hasLocation
      ? undefined
      : 'Include your city and country/region so location filters parse cleanly.',
    issueSamples: hasLocation ? [] : ['Location field is empty'],
  });

  // 4. LinkedIn / portfolio link
  const hasProfileLink = Boolean(
    profile.personalDetails.linkedinUrl.trim() ||
      profile.personalDetails.portfolioUrl.trim() ||
      profile.personalDetails.githubUrl.trim() ||
      profile.personalDetails.website.trim() ||
      profile.personalDetails.links.some((l) => l.url.trim().length > 0),
  );
  checks.push({
    id: 'ats-contact-links',
    category: 'completeness',
    tier: 'ats',
    status: hasProfileLink ? 'pass' : 'warn',
    label: 'LinkedIn or portfolio link',
    detail: hasProfileLink
      ? 'Professional profile or portfolio URL is included.'
      : 'No LinkedIn, GitHub, or portfolio link found.',
    recommendation: hasProfileLink
      ? undefined
      : 'Add a LinkedIn profile or portfolio link to support recruiter verification.',
    issueSamples: hasProfileLink ? [] : ['No LinkedIn/portfolio URL listed'],
  });

  // 5. Headline presence
  const hasHeadline =
    designConfig.visibility.showHeadline && profile.headline.trim().length >= 3;
  checks.push({
    id: 'ats-headline',
    category: 'structure',
    tier: 'ats',
    status: hasHeadline ? 'pass' : 'warn',
    label: 'Target role headline presence',
    detail: hasHeadline
      ? `Role headline visible ("${profile.headline.trim().slice(0, 60)}").`
      : 'Professional headline is missing or hidden.',
    recommendation: hasHeadline
      ? undefined
      : 'Add a concise role headline matching the position title you are targeting.',
    issueSamples: hasHeadline ? [] : ['Headline missing or hidden'],
  });

  // 6. Summary presence & word length (35-120 words good)
  const summaryVisible = !hidden.has('summary');
  const summaryWords = countWords(profile.summary);
  checks.push({
    id: 'ats-summary-length',
    category: 'structure',
    tier: 'ats',
    status:
      !summaryVisible || summaryWords === 0
        ? 'fail'
        : summaryWords >= 35 && summaryWords <= 120
          ? 'pass'
          : 'warn',
    label: 'Summary presence & length (35–120 words)',
    detail: !summaryVisible
      ? 'Professional Summary section is currently hidden.'
      : summaryWords === 0
        ? 'Professional Summary is empty.'
        : `Professional Summary is ${summaryWords} words (optimal range: 35–120 words).`,
    recommendation:
      !summaryVisible || summaryWords < 35 || summaryWords > 120
        ? 'Keep your Professional Summary visible and calibrated between 35 and 120 words.'
        : undefined,
    issueSamples:
      !summaryVisible || summaryWords === 0 || summaryWords < 35 || summaryWords > 120
        ? [`Summary: ${summaryVisible ? `${summaryWords} words` : 'hidden'}`]
        : [],
  });

  return checks;
}
