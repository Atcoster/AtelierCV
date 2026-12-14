import type { CareerProfile, CVDocument } from '@/types';

export interface ProfilePillarDatum {
  id: string;
  labelKey: string;
  score: number;
  detailCount: number;
}

export interface AtsHealthBreakdown {
  score: number;
  passedChecks: number;
  totalChecks: number;
  quantifiedBulletPercent: number;
  keywordCoveragePercent: number;
  matchedKeywordsCount: number;
  missingKeywordsCount: number;
}

/** Computes 5 real readiness pillars (0–100%) from the active CareerProfile. */
export function buildProfileRadarSeries(profile: CareerProfile | null): ProfilePillarDatum[] {
  if (!profile) {
    return [
      { id: 'identity', labelKey: 'dashboard.pillarIdentity', score: 0, detailCount: 0 },
      { id: 'experience', labelKey: 'dashboard.pillarExperience', score: 0, detailCount: 0 },
      { id: 'education', labelKey: 'dashboard.pillarEducation', score: 0, detailCount: 0 },
      { id: 'skills', labelKey: 'dashboard.pillarSkills', score: 0, detailCount: 0 },
      { id: 'extras', labelKey: 'dashboard.pillarExtras', score: 0, detailCount: 0 },
    ];
  }

  let identityScore = 0;
  let identityCount = 0;
  if (profile.personalDetails.fullName.trim()) { identityScore += 25; identityCount += 1; }
  if (profile.personalDetails.email.trim()) { identityScore += 20; identityCount += 1; }
  if (profile.personalDetails.location.trim()) { identityScore += 15; identityCount += 1; }
  if (profile.headline.trim()) { identityScore += 20; identityCount += 1; }
  if (profile.summary.trim().length >= 40) { identityScore += 20; identityCount += 1; }

  const roleCount = profile.workExperience.length;
  const hasBullets = profile.workExperience.some((w) => w.highlights.length > 0);
  const expBase = roleCount === 0 ? 0 : roleCount === 1 ? 55 : roleCount === 2 ? 75 : 90;
  const expScore = roleCount === 0 ? 0 : Math.min(100, expBase + (hasBullets ? 10 : 0));

  const eduCount = profile.education.length;
  const hasCompleteEdu = profile.education.some((e) => e.degree.trim() && e.institution.trim());
  const eduScore = eduCount === 0 ? 0 : eduCount >= 2 || hasCompleteEdu ? 100 : 75;

  const skillCount = profile.skills.length;
  const skillsScore = Math.min(100, Math.round((skillCount / 8) * 100));

  const extraCount =
    profile.projects.length +
    profile.certifications.length +
    profile.languages.length +
    profile.volunteer.length;
  const extrasScore = extraCount === 0 ? 0 : extraCount === 1 ? 45 : extraCount === 2 ? 75 : 100;

  return [
    { id: 'identity', labelKey: 'dashboard.pillarIdentity', score: identityScore, detailCount: identityCount },
    { id: 'experience', labelKey: 'dashboard.pillarExperience', score: expScore, detailCount: roleCount },
    { id: 'education', labelKey: 'dashboard.pillarEducation', score: eduScore, detailCount: eduCount },
    { id: 'skills', labelKey: 'dashboard.pillarSkills', score: skillsScore, detailCount: skillCount },
    { id: 'extras', labelKey: 'dashboard.pillarExtras', score: extrasScore, detailCount: extraCount },
  ];
}

/** Extracts real ATS check, bullet impact, and keyword coverage breakdown from a CV. */
export function buildAtsHealthBreakdown(cv: CVDocument | undefined): AtsHealthBreakdown | null {
  const report = cv?.atsReport;
  if (!report) return null;

  const checks = report.checks ?? [];
  const passedFromChecks = checks.filter((c) => c.status === 'pass').length;
  const totalChecks = report.contentMetrics?.totalChecks ?? checks.length;
  const passedChecks = report.contentMetrics?.passedChecks ?? passedFromChecks;

  return {
    score: Math.max(0, Math.min(100, Math.round(report.score))),
    passedChecks,
    totalChecks,
    quantifiedBulletPercent: Math.round(report.contentMetrics?.quantifiedBulletPercent ?? 0),
    keywordCoveragePercent: Math.round(report.keywordCoveragePercent ?? 0),
    matchedKeywordsCount: report.matchedKeywords.length,
    missingKeywordsCount: report.missingKeywords.length,
  };
}
