import {
  CareerProfileSchema,
  type CareerProfile,
  type KeyAchievementItem,
  type StrengthItem,
} from '@/types';
import {
  comparePersonNames,
  extractLinkedInSlug,
  hasSubstantialCareerData,
  normalizeEmailKey,
} from '../profile-match-keys';
import {
  mergeAdditionalSections,
  mergeByTitle,
  mergeCertifications,
  mergeInterests,
  mergeProjects,
  mergeRecommendations,
  mergeUnassignedItems,
  mergeVolunteer,
} from './collections';
import { mergeLinks, mergeSourceRefs, nonEmptyOrFallback, orFallback, pickPhotoConfig } from './primitives';
import { mergeLanguages, mergeSkills } from './skills-languages';
import type { ProfileMergeChoices } from './types';
import { mergeEducation, mergeWorkExperience } from './work-education';

function clampProfileArrays(profile: CareerProfile): CareerProfile {
  return {
    ...profile,
    workExperience: profile.workExperience.slice(0, 100),
    education: profile.education.slice(0, 50),
    skills: profile.skills.slice(0, 200),
    certifications: profile.certifications.slice(0, 100),
    languages: profile.languages.slice(0, 50),
    projects: profile.projects.slice(0, 100),
    volunteer: profile.volunteer.slice(0, 100),
    recommendations: profile.recommendations.slice(0, 100),
    additionalSections: profile.additionalSections.slice(0, 50),
    keyAchievements: (profile.keyAchievements ?? []).slice(0, 50),
    strengths: (profile.strengths ?? []).slice(0, 50),
    myTime: (profile.myTime ?? []).slice(0, 20),
    interests: (profile.interests ?? []).slice(0, 50),
    unassignedItems: (profile.unassignedItems ?? []).slice(0, 60),
    diagnostics: profile.diagnostics.slice(0, 200),
    sources: profile.sources.slice(0, 200),
  };
}

function resolveHeadline(base: CareerProfile, incoming: CareerProfile, choice?: 'keep' | 'incoming'): string {
  if (choice === 'incoming') return orFallback(incoming.headline, base.headline);
  return orFallback(base.headline, incoming.headline);
}

function resolveSummary(base: CareerProfile, incoming: CareerProfile, choice?: 'keep' | 'incoming'): string {
  const baseSummary = base.summary.trim();
  const incSummary = incoming.summary.trim();
  if (choice === 'keep') return baseSummary || incoming.summary;
  if (choice === 'incoming') return incSummary || base.summary;
  if (baseSummary.length === 0) return incSummary;
  if (baseSummary.length < 40 && incSummary.length > baseSummary.length) return incSummary;
  return base.summary;
}

function mergeReplaceMode(
  base: CareerProfile,
  incoming: CareerProfile,
  photoConfig: CareerProfile['personalDetails']['photoConfig'],
): CareerProfile {
  const baseEmail = normalizeEmailKey(base.personalDetails.email);
  const incEmail = normalizeEmailKey(incoming.personalDetails.email);
  const emailsMatch = Boolean(baseEmail && incEmail && baseEmail === incEmail);
  const baseSlug = extractLinkedInSlug(base.personalDetails);
  const incSlug = extractLinkedInSlug(incoming.personalDetails);
  const slugsMatch = Boolean(baseSlug && incSlug && baseSlug === incSlug);
  const isCrossPerson =
    hasSubstantialCareerData(base) &&
    comparePersonNames(base.personalDetails.fullName, incoming.personalDetails.fullName) === 'conflict' &&
    !emailsMatch &&
    !slugsMatch;

  if (isCrossPerson) {
    return CareerProfileSchema.parse(
      clampProfileArrays({ ...incoming, updatedAt: new Date().toISOString() }),
    );
  }

  return CareerProfileSchema.parse(
    clampProfileArrays({
      ...incoming,
      personalDetails: {
        ...incoming.personalDetails,
        fullName: orFallback(incoming.personalDetails.fullName, base.personalDetails.fullName),
        email: orFallback(incoming.personalDetails.email, base.personalDetails.email),
        photoConfig,
      },
      keyAchievements: nonEmptyOrFallback(incoming.keyAchievements, base.keyAchievements),
      strengths: nonEmptyOrFallback(incoming.strengths, base.strengths),
      interests: nonEmptyOrFallback(incoming.interests, base.interests),
      myTime: nonEmptyOrFallback(incoming.myTime, base.myTime),
      lifePhilosophy: incoming.lifePhilosophy?.quote?.trim()
        ? incoming.lifePhilosophy
        : base.lifePhilosophy ?? { quote: '', author: '' },
      updatedAt: new Date().toISOString(),
    }),
  );
}

function mergeAdditiveMode(
  base: CareerProfile,
  incoming: CareerProfile,
  photoConfig: CareerProfile['personalDetails']['photoConfig'],
  choices?: ProfileMergeChoices,
): CareerProfile {
  return CareerProfileSchema.parse(
    clampProfileArrays({
      ...base,
      personalDetails: {
        ...base.personalDetails,
        fullName: orFallback(base.personalDetails.fullName, incoming.personalDetails.fullName),
        preferredName: base.personalDetails.preferredName?.trim() || incoming.personalDetails.preferredName,
        email: orFallback(base.personalDetails.email, incoming.personalDetails.email),
        phone: orFallback(base.personalDetails.phone, incoming.personalDetails.phone),
        location: orFallback(base.personalDetails.location, incoming.personalDetails.location),
        website: orFallback(base.personalDetails.website, incoming.personalDetails.website),
        linkedinUrl: orFallback(base.personalDetails.linkedinUrl, incoming.personalDetails.linkedinUrl),
        githubUrl: orFallback(base.personalDetails.githubUrl, incoming.personalDetails.githubUrl),
        portfolioUrl: orFallback(base.personalDetails.portfolioUrl, incoming.personalDetails.portfolioUrl),
        links: mergeLinks(base.personalDetails.links, incoming.personalDetails.links),
        photoConfig,
        sourceRefs: mergeSourceRefs(base.personalDetails.sourceRefs, incoming.personalDetails.sourceRefs),
      },
      headline: resolveHeadline(base, incoming, choices?.headline),
      summary: resolveSummary(base, incoming, choices?.summary),
      workExperience: mergeWorkExperience(base.workExperience, incoming.workExperience),
      education: mergeEducation(base.education, incoming.education),
      skills: mergeSkills(base.skills, incoming.skills),
      certifications: mergeCertifications(base.certifications, incoming.certifications),
      languages: mergeLanguages(base.languages, incoming.languages),
      projects: mergeProjects(base.projects, incoming.projects),
      volunteer: mergeVolunteer(base.volunteer, incoming.volunteer),
      recommendations: mergeRecommendations(base.recommendations, incoming.recommendations),
      additionalSections: mergeAdditionalSections(base.additionalSections, incoming.additionalSections),
      keyAchievements: mergeByTitle<KeyAchievementItem>(base.keyAchievements ?? [], incoming.keyAchievements ?? []),
      strengths: mergeByTitle<StrengthItem>(base.strengths ?? [], incoming.strengths ?? []),
      interests: mergeInterests(base.interests ?? [], incoming.interests ?? []),
      unassignedItems: mergeUnassignedItems(base.unassignedItems ?? [], incoming.unassignedItems ?? []),
      myTime: nonEmptyOrFallback(base.myTime, incoming.myTime),
      lifePhilosophy: base.lifePhilosophy?.quote?.trim()
        ? base.lifePhilosophy
        : incoming.lifePhilosophy ?? { quote: '', author: '' },
      diagnostics: incoming.diagnostics.length > 0 ? incoming.diagnostics : base.diagnostics,
      sources: mergeSourceRefs(base.sources, incoming.sources),
      updatedAt: new Date().toISOString(),
    }),
  );
}

/**
 * Smartly merges or replaces a base CareerProfile with an imported CareerProfile.
 * Protects against cross-person overwrites on replace, deduplicates overlapping entries,
 * reconciles employment states, and clamps every array to CareerProfileSchema bounds.
 */
export function smartMergeProfiles(
  baseInput: CareerProfile,
  incomingInput: CareerProfile,
  mode: 'merge' | 'replace' = 'merge',
  choices?: ProfileMergeChoices,
): CareerProfile {
  const base = CareerProfileSchema.parse(baseInput);
  const incoming = CareerProfileSchema.parse(incomingInput);
  const photoConfig = pickPhotoConfig(base.personalDetails.photoConfig, incoming.personalDetails.photoConfig);

  if (mode === 'replace') {
    return mergeReplaceMode(base, incoming, photoConfig);
  }
  return mergeAdditiveMode(base, incoming, photoConfig, choices);
}
