import { CareerProfileSchema, type CareerProfile, type ProfileDiagnostic, type ProfileSummary, type WorkExperienceItem } from '@/types';
import { areCompaniesCompatible, areSchoolsCompatible, comparePersonNames, extractLinkedInSlug, hasSubstantialCareerData, normalizeEmailKey, normalizePhoneKey } from './profile-match-keys';
import { smartMergeProfiles, type ProfileMergeChoices } from './profile-merger';

export type IdentityVerdict = 'same' | 'uncertain' | 'mismatch';
export type IdentityReasonCode =
  | 'name_diff' | 'email_diff' | 'phone_diff' | 'linkedin_diff'
  | 'no_career_overlap' | 'missing_incoming_identity' | 'scanned_pdf' | 'matched_other_profile';

export interface ImportIdentityAssessment {
  verdict: IdentityVerdict; reasons: IdentityReasonCode[]; matchedOtherProfile: ProfileSummary | null;
  incomingMissingIdentity: boolean; activeHasCareerData: boolean;
}
export interface TextConflictPreview { current: string; incoming: string; recommended: 'keep' | 'incoming'; }
export interface ImportMergePreview {
  mergedProfile: CareerProfile;
  addedRoles: number; enrichedRoles: number; addedEducation: number; addedSkills: number;
  addedProjects: number; addedCertifications: number; addedLanguages: number; addedHighlights: number;
  totalNewItems: number; richnessComparison: 'richer' | 'shorter' | 'similar';
  headlineConflict: TextConflictPreview | null; summaryConflict: TextConflictPreview | null;
  replaceLoss: {
    hasLoss: boolean; lostRoles: number; lostSkills: number; lostEducation: number;
    lostProjects: number; lostCertifications: number; lostLanguages: number;
    lostHighlights: number; richnessDropPct: number;
  };
}
export interface AssessImportIdentityOptions {
  activeProfileId?: string; savedProfiles?: ProfileSummary[]; isLikelyScanned?: boolean; diagnostics?: ProfileDiagnostic[];
}

const normText = (s: string): string => s.trim().toLowerCase().replace(/\s+/g, ' ');
const posDiff = (after: number, before: number): number => Math.max(0, after - before);
const sumHighlights = (items: WorkExperienceItem[]): number => items.reduce((acc, w) => acc + w.highlights.length, 0);

function hasCareerOverlap(a: CareerProfile, b: CareerProfile): boolean {
  return (
    a.workExperience.some((wa) => b.workExperience.some((wb) => areCompaniesCompatible(wa.company, wb.company))) ||
    a.education.some((ea) => b.education.some((eb) => areSchoolsCompatible(ea.institution, eb.institution)))
  );
}

function findMatchedOtherProfile(incoming: CareerProfile, options?: AssessImportIdentityOptions): ProfileSummary | null {
  const candidates = (options?.savedProfiles ?? []).filter((p) => (options?.activeProfileId ? p.id !== options.activeProfileId : !p.isActive));
  const incEmail = normalizeEmailKey(incoming.personalDetails.email);
  let strongMatch: ProfileSummary | null = null;
  for (const candidate of candidates) {
    const cEmail = normalizeEmailKey(candidate.email);
    if (incEmail && cEmail && incEmail === cEmail) return candidate;
    const cmp = comparePersonNames(candidate.fullName, incoming.personalDetails.fullName);
    if (cmp === 'exact') return candidate;
    if (cmp === 'strong' && !strongMatch) strongMatch = candidate;
  }
  return strongMatch;
}

export function assessImportIdentity(
  activeProfile: CareerProfile,
  incomingProfile: CareerProfile,
  options?: AssessImportIdentityOptions,
): ImportIdentityAssessment {
  const activeHasCareerData = hasSubstantialCareerData(activeProfile);
  const [activeEmail, incEmail] = [normalizeEmailKey(activeProfile.personalDetails.email), normalizeEmailKey(incomingProfile.personalDetails.email)];
  const [activePhone, incPhone] = [normalizePhoneKey(activeProfile.personalDetails.phone), normalizePhoneKey(incomingProfile.personalDetails.phone)];
  const [activeSlug, incSlug] = [extractLinkedInSlug(activeProfile.personalDetails), extractLinkedInSlug(incomingProfile.personalDetails)];
  const nameCmp = comparePersonNames(activeProfile.personalDetails.fullName, incomingProfile.personalDetails.fullName);
  const [emailMatch, emailConflict] = [Boolean(activeEmail && incEmail && activeEmail === incEmail), Boolean(activeEmail && incEmail && activeEmail !== incEmail)];
  const [phoneMatch, phoneConflict] = [Boolean(activePhone && incPhone && activePhone === incPhone), Boolean(activePhone && incPhone && activePhone !== incPhone)];
  const [slugMatch, slugConflict] = [Boolean(activeSlug && incSlug && activeSlug === incSlug), Boolean(activeSlug && incSlug && activeSlug !== incSlug)];
  const incomingMissingIdentity = !incomingProfile.personalDetails.fullName.trim() && !incEmail;
  const isScanned = Boolean(options?.isLikelyScanned || options?.diagnostics?.some((d) => /scanned/i.test(d.id) || /scanned/i.test(d.title)));
  const bothHaveHistory = (activeProfile.workExperience.length > 0 || activeProfile.education.length > 0) && (incomingProfile.workExperience.length > 0 || incomingProfile.education.length > 0);
  const careerOverlap = hasCareerOverlap(activeProfile, incomingProfile);

  const reasons: IdentityReasonCode[] = [];
  if (activeHasCareerData && nameCmp === 'conflict') reasons.push('name_diff');
  if (activeHasCareerData && emailConflict) reasons.push('email_diff');
  if (activeHasCareerData && phoneConflict) reasons.push('phone_diff');
  if (activeHasCareerData && slugConflict) reasons.push('linkedin_diff');
  if (activeHasCareerData && bothHaveHistory && !careerOverlap) reasons.push('no_career_overlap');
  if (incomingMissingIdentity) reasons.push('missing_incoming_identity');
  if (isScanned) reasons.push('scanned_pdf');

  let verdict: IdentityVerdict = 'same';
  if (!activeHasCareerData) verdict = incomingMissingIdentity || isScanned ? 'uncertain' : 'same';
  else if (emailMatch || slugMatch) verdict = nameCmp === 'conflict' ? 'uncertain' : 'same';
  else if (nameCmp === 'conflict' || slugConflict || (emailConflict && phoneConflict && !careerOverlap)) verdict = 'mismatch';
  else if (incomingMissingIdentity || isScanned || nameCmp === 'weak' || nameCmp === 'empty' || (!careerOverlap && !phoneMatch && (emailConflict || bothHaveHistory))) verdict = 'uncertain';

  const matchedOtherProfile = verdict !== 'same' || !activeHasCareerData ? findMatchedOtherProfile(incomingProfile, options) : null;
  if (matchedOtherProfile) {
    reasons.push('matched_other_profile');
    if (!activeHasCareerData && verdict === 'same') verdict = 'uncertain';
  }
  return { verdict, reasons, matchedOtherProfile, incomingMissingIdentity, activeHasCareerData };
}

const computeRichnessScore = (p: CareerProfile): number =>
  p.workExperience.length * 10 + sumHighlights(p.workExperience) * 2 + p.education.length * 6 + p.skills.length * 1.5 +
  p.projects.length * 5 + p.certifications.length * 3 + p.languages.length * 2 + Math.min(5, Math.floor(p.summary.trim().length / 80)) + (p.headline.trim() ? 2 : 0);

const isRoleEnriched = (before: WorkExperienceItem, after: WorkExperienceItem): boolean =>
  (after.summary.trim() !== before.summary.trim() && after.summary.trim().length > 0) ||
  after.highlights.length > before.highlights.length || after.technologies.length > before.technologies.length ||
  (!before.location.trim() && Boolean(after.location.trim())) || (!before.workMode && Boolean(after.workMode)) ||
  (!before.startDate.trim() && Boolean(after.startDate.trim())) || after.endDate.trim() !== before.endDate.trim();

const buildTextConflict = (curRaw: string, incRaw: string, recommendIncoming: boolean): TextConflictPreview | null => {
  const [cur, inc] = [curRaw.trim(), incRaw.trim()];
  return cur && inc && normText(cur) !== normText(inc) ? { current: cur, incoming: inc, recommended: recommendIncoming ? 'incoming' : 'keep' } : null;
};

export function computeImportMergePreview(baseInput: CareerProfile, incomingInput: CareerProfile, choices?: ProfileMergeChoices): ImportMergePreview {
  const [base, incoming] = [CareerProfileSchema.parse(baseInput), CareerProfileSchema.parse(incomingInput)];
  const mergedProfile = smartMergeProfiles(base, incoming, 'merge', choices);
  const replacedProfile = smartMergeProfiles(base, incoming, 'replace', choices);
  const mergedById = new Map(mergedProfile.workExperience.map((w) => [w.id, w]));
  const enrichedRoles = base.workExperience.filter((cur) => { const after = mergedById.get(cur.id); return after ? isRoleEnriched(cur, after) : false; }).length;

  const addedRoles = posDiff(mergedProfile.workExperience.length, base.workExperience.length);
  const addedEducation = posDiff(mergedProfile.education.length, base.education.length);
  const addedSkills = posDiff(mergedProfile.skills.length, base.skills.length);
  const addedProjects = posDiff(mergedProfile.projects.length, base.projects.length);
  const addedCertifications = posDiff(mergedProfile.certifications.length, base.certifications.length);
  const addedLanguages = posDiff(mergedProfile.languages.length, base.languages.length);
  const addedHighlights = posDiff(sumHighlights(mergedProfile.workExperience), sumHighlights(base.workExperience));
  const totalNewItems = addedRoles + addedEducation + addedSkills + addedProjects + addedCertifications + addedLanguages;

  const [baseScore, incScore] = [computeRichnessScore(base), computeRichnessScore(incoming)];
  const richnessComparison: ImportMergePreview['richnessComparison'] =
    baseScore === 0 ? (incScore > 0 ? 'richer' : 'similar') : incScore >= baseScore * 1.15 ? 'richer' : incScore <= baseScore * 0.85 ? 'shorter' : 'similar';
  const headlineConflict = buildTextConflict(base.headline, incoming.headline, base.headline.trim().length < 15 && incoming.headline.trim().length >= 25);
  const summaryConflict = buildTextConflict(base.summary, incoming.summary, base.summary.trim().length < 40 && incoming.summary.trim().length > base.summary.trim().length);

  const lostRoles = posDiff(mergedProfile.workExperience.length, replacedProfile.workExperience.length);
  const lostSkills = posDiff(mergedProfile.skills.length, replacedProfile.skills.length);
  const lostEducation = posDiff(mergedProfile.education.length, replacedProfile.education.length);
  const lostProjects = posDiff(mergedProfile.projects.length, replacedProfile.projects.length);
  const lostCertifications = posDiff(mergedProfile.certifications.length, replacedProfile.certifications.length);
  const lostLanguages = posDiff(mergedProfile.languages.length, replacedProfile.languages.length);
  const lostHighlights = posDiff(sumHighlights(mergedProfile.workExperience), sumHighlights(replacedProfile.workExperience));
  const replacedScore = computeRichnessScore(replacedProfile);
  const richnessDropPct = baseScore > 0 && replacedScore < baseScore ? Math.min(100, Math.round(((baseScore - replacedScore) / baseScore) * 100)) : 0;

  return {
    mergedProfile, addedRoles, enrichedRoles, addedEducation, addedSkills, addedProjects, addedCertifications, addedLanguages, addedHighlights, totalNewItems,
    richnessComparison, headlineConflict, summaryConflict,
    replaceLoss: {
      hasLoss: lostRoles + lostSkills + lostEducation + lostProjects + lostCertifications + lostLanguages + lostHighlights > 0,
      lostRoles, lostSkills, lostEducation, lostProjects, lostCertifications, lostLanguages, lostHighlights, richnessDropPct,
    },
  };
}

/** Returns true when the active profile is empty, uncolliding, and incoming has valid identity + career data. */
export function shouldAutoApplyEmptyProfileImport(
  activeProfile: CareerProfile,
  incomingProfile: CareerProfile,
  options?: AssessImportIdentityOptions,
): boolean {
  if (options?.isLikelyScanned || !hasSubstantialCareerData(incomingProfile)) return false;
  const assessment = assessImportIdentity(activeProfile, incomingProfile, options);
  return (
    !assessment.activeHasCareerData &&
    !assessment.matchedOtherProfile &&
    assessment.verdict === 'same' &&
    !assessment.incomingMissingIdentity
  );
}

/** Builds a direct merge decision when an empty profile can safely skip manual reconciliation. */
export function tryBuildEmptyProfileDecision(
  activeProfile: CareerProfile,
  incomingProfile: CareerProfile,
  fallbackPersonLabel: string,
  options?: AssessImportIdentityOptions,
) {
  if (!shouldAutoApplyEmptyProfileImport(activeProfile, incomingProfile, options)) return null;
  const choices: ProfileMergeChoices = { headline: 'incoming', summary: 'incoming' };
  return {
    mode: 'merge' as const,
    targetProfileId: options?.activeProfileId ?? null,
    targetProfile: activeProfile,
    mergedProfile: smartMergeProfiles(activeProfile, incomingProfile, 'merge', choices),
    incomingProfile,
    choices,
    isDifferentPerson: false,
    switchedFromActive: false,
    targetPersonLabel: incomingProfile.personalDetails.fullName.trim() || fallbackPersonLabel,
  };
}
