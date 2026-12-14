import { collectLosslessUnassignedItems } from './lossless-capture';
import { parseCertificationLines } from './reconstructor/certifications-parser';
import { detectProfileDiagnostics } from './reconstructor/diagnostics';
import { parseEducationLines } from './reconstructor/education-parser';
import {
  buildAdditionalSections,
  parseAchievementsLines,
  parseInterestsLines,
  parseStrengthsLines,
} from './reconstructor/extra-sections';
import { extractContactAndPersonalDetails } from './reconstructor/header-contact';
import { makeSourceRef } from './reconstructor/helpers';
import {
  parseProjectLines,
  parseRecommendationLines,
  parseVolunteerLines,
} from './reconstructor/projects-volunteer';
import { splitTextIntoSectionBuckets } from './reconstructor/section-split';
import {
  appendWorkTechSkills,
  parseLanguageLines,
  parseSkillsLines,
} from './reconstructor/skills-languages';
import { parseExperienceLines } from './reconstructor/work-parser';
import {
  CareerProfileSchema,
  type CareerProfile,
  type ProfileDiagnostic,
  type SourceType,
} from '@/types';

export { detectProfileDiagnostics };

function dedupeSummaryText(lines: string[]): string {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const raw of lines) {
    const cleanLine = raw
      .replace(/\s*(?:…|\.\.\.)\s*(?:see\s+more|show\s+more|more|ver\s+más|mostrar\s+más|más|mehr\s+anzeigen|voir\s+plus|meer\s+weergeven)\s*$/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (!cleanLine) continue;
    const key = cleanLine.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(cleanLine);
  }
  const joined = unique.join(' ').replace(/\s{2,}/g, ' ').trim();
  if (joined.length >= 40) {
    const mid = Math.floor(joined.length / 2);
    if (joined.length % 2 === 0 && joined.slice(0, mid) === joined.slice(mid)) {
      return joined.slice(0, mid);
    }
    if (joined.length % 2 === 1 && joined[mid] === ' ' && joined.slice(0, mid) === joined.slice(mid + 1)) {
      return joined.slice(0, mid);
    }
  }
  return joined;
}

export function reconstructProfileFromText(
  rawText: string,
  options?: {
    sourceType?: SourceType;
    fileName?: string;
  },
): {
  profile: CareerProfile;
  diagnostics: ProfileDiagnostic[];
} {
  const sourceType = options?.sourceType ?? 'manual';
  const fileName = options?.fileName;
  const cleanedRawText = rawText
    .replace(/\u00a0/g, ' ')
    .replace(/^[ \t]*Page \d+ of \d+[ \t]*$/gim, '');

  const { buckets, explicitOrphans } = splitTextIntoSectionBuckets(cleanedRawText);

  const baseRef = makeSourceRef(sourceType, fileName, 'document', rawText.slice(0, 140), 0.85);
  const { personalDetails, headline } = extractContactAndPersonalDetails(
    buckets.header,
    rawText,
    baseRef,
  );

  const summary = dedupeSummaryText(buckets.summary);
  const { items: workExperience, orphans: expOrphans } = parseExperienceLines(
    buckets.experience,
    sourceType,
    fileName,
  );
  explicitOrphans.push(...expOrphans);
  const education = parseEducationLines(buckets.education, sourceType, fileName);
  const skills = parseSkillsLines(buckets.skills, sourceType, fileName);
  appendWorkTechSkills(skills, workExperience, sourceType, fileName);

  const certifications = parseCertificationLines(buckets.certifications, sourceType, fileName);
  const languages = parseLanguageLines(buckets.languages, sourceType, fileName);
  const projects = parseProjectLines(buckets.projects, sourceType, fileName);
  const volunteer = parseVolunteerLines(buckets.volunteer, sourceType, fileName);
  const recommendations = parseRecommendationLines(
    buckets.recommendations,
    sourceType,
    fileName,
  );
  const interests = parseInterestsLines(buckets.interests);
  const strengths = parseStrengthsLines(buckets.strengths, sourceType, fileName);
  const keyAchievements = parseAchievementsLines(buckets.achievements, sourceType, fileName);
  const additionalSections = buildAdditionalSections(buckets, sourceType, fileName);

  const profile = CareerProfileSchema.parse({
    personalDetails,
    headline: headline || (workExperience[0]?.role ?? ''),
    summary,
    workExperience,
    education,
    skills,
    certifications,
    languages,
    projects,
    volunteer,
    recommendations,
    additionalSections,
    interests,
    strengths,
    keyAchievements,
    unassignedItems: [],
    diagnostics: [],
    sources: [baseRef],
    updatedAt: new Date().toISOString(),
  });

  profile.unassignedItems = collectLosslessUnassignedItems(cleanedRawText, profile, explicitOrphans);
  const diagnostics = detectProfileDiagnostics(profile);
  profile.diagnostics = diagnostics;

  return { profile, diagnostics };
}
