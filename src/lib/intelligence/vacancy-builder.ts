import {
  JobAnalysisPayloadSchema,
  type CareerProfile,
  type JobAnalysisPayload,
  type JobRequirementItem,
} from '@/types';
import { assessJobAuthenticity } from './vacancy-authenticity';
import {
  CERTIFICATION_PATTERNS,
  KNOWN_LANGUAGES,
  KNOWN_SOFT_SKILLS,
  KNOWN_TECHNICAL_SKILLS,
} from './vacancy-lexicons';
import {
  checkProfileMatch,
  detectIndustry,
  detectSeniority,
  extractMatchingTerms,
  matchesSkillTerm,
  splitSections,
} from './vacancy-parser';

export interface VacancyAnalysisResult {
  jobTitle: string;
  companyName: string;
  sourceUrl: string | null;
  rawDescription: string;
  location: string;
  industry: string;
  seniority: string;
  requiredExperience: string;
  requiredSkills: string[];
  preferredSkills: string[];
  technicalRequirements: string[];
  softSkills: string[];
  responsibilities: string[];
  qualifications: string[];
  certifications: string[];
  keywords: string[];
  languages: string[];
  analysis: JobAnalysisPayload;
  fetchWarning?: string;
}

export function buildVacancyResult(params: {
  effectiveText: string;
  titleHint: string;
  companyHint: string;
  locationHint: string;
  sourceUrl: string | null;
  fetchWarning?: string;
  profile?: CareerProfile | null;
}): VacancyAnalysisResult {
  const { effectiveText, titleHint, companyHint, locationHint, sourceUrl, fetchWarning, profile } =
    params;

  const workMode = /\bremote\b/i.test(effectiveText)
    ? /\bhybrid\b/i.test(effectiveText)
      ? 'Hybrid / Remote'
      : 'Remote'
    : /\bhybrid\b/i.test(effectiveText)
      ? 'Hybrid'
      : /\bon[- ]?site\b/i.test(effectiveText)
        ? 'On-site'
        : '';

  const compMatch = effectiveText.match(
    /(?:CHF|EUR|USD|GBP|\$|€|£)\s?\d{2,3}(?:[,.]?\d{3}|k)(?:\s*[-–—to]+\s*(?:CHF|EUR|USD|GBP|\$|€|£)?\s?\d{2,3}(?:[,.]?\d{3}|k))?/i,
  );
  const expMatch = effectiveText.match(/(\d+\+?\s*(?:to\s*\d+\s*)?years?\s+(?:of\s+)?experience)/i);

  const seniority = detectSeniority(effectiveText, titleHint);
  const industry = detectIndustry(effectiveText);
  const { responsibilities, qualifications, preferredLines } = splitSections(effectiveText);

  const allTech = extractMatchingTerms(effectiveText, KNOWN_TECHNICAL_SKILLS);
  const softSkills = extractMatchingTerms(effectiveText, KNOWN_SOFT_SKILLS);
  const languages = extractMatchingTerms(effectiveText, KNOWN_LANGUAGES);

  const certifications: string[] = [];
  for (const pattern of CERTIFICATION_PATTERNS) {
    const matches = effectiveText.match(pattern) ?? [];
    for (const m of matches) {
      if (!certifications.includes(m.trim())) certifications.push(m.trim());
    }
  }

  const preferredSectionText = preferredLines.join(' ');
  const preferredSkills: string[] = [];
  const requiredSkills: string[] = [];

  for (const skill of allTech) {
    if (preferredSectionText && matchesSkillTerm(preferredSectionText, skill)) {
      preferredSkills.push(skill);
    } else {
      requiredSkills.push(skill);
    }
  }

  const keywords = Array.from(
    new Set([...requiredSkills, ...preferredSkills, ...softSkills.slice(0, 4)]),
  ).slice(0, 18);

  const requirements: JobRequirementItem[] = [
    ...requiredSkills.slice(0, 8).map((skill) => ({
      label: skill,
      importance: 'must-have' as const,
      category: 'technical' as const,
      matchedInProfile: checkProfileMatch(skill, profile),
    })),
    ...preferredSkills.slice(0, 4).map((skill) => ({
      label: skill,
      importance: 'preferred' as const,
      category: 'technical' as const,
      matchedInProfile: checkProfileMatch(skill, profile),
    })),
    ...softSkills.slice(0, 3).map((skill) => ({
      label: skill,
      importance: 'preferred' as const,
      category: 'soft-skill' as const,
      matchedInProfile: checkProfileMatch(skill, profile),
    })),
    ...certifications.slice(0, 2).map((cert) => ({
      label: cert,
      importance: 'bonus' as const,
      category: 'credential' as const,
      matchedInProfile: checkProfileMatch(cert, profile),
    })),
  ];

  const topSkillsText = requiredSkills.slice(0, 4).join(', ') || 'your core domain strengths';
  const authenticity = assessJobAuthenticity(effectiveText, titleHint, companyHint);
  const analysis = JobAnalysisPayloadSchema.parse({
    seniority,
    department: industry,
    workMode,
    location: locationHint,
    compensationRange: compMatch?.[0] ?? '',
    coreResponsibilities: responsibilities.slice(0, 6),
    mustHaveSkills: requiredSkills.slice(0, 12),
    niceToHaveSkills: preferredSkills.slice(0, 10),
    keywords,
    requirements,
    tailoringStrategy: `Prioritize verifiable experience demonstrating ${topSkillsText} and align your summary with ${seniority.toLowerCase()} expectations at ${companyHint}.`,
    suggestedSummaryAngle: `${seniority} candidate with verified impact in ${topSkillsText}, tailored for ${titleHint} at ${companyHint}.`,
    authenticity,
  });

  return {
    jobTitle: titleHint,
    companyName: companyHint,
    sourceUrl,
    rawDescription: effectiveText,
    location: locationHint,
    industry,
    seniority,
    requiredExperience: expMatch?.[1] ?? 'Not explicitly specified',
    requiredSkills,
    preferredSkills,
    technicalRequirements: allTech,
    softSkills,
    responsibilities: responsibilities.slice(0, 8),
    qualifications: qualifications.slice(0, 8),
    certifications,
    keywords,
    languages,
    analysis,
    fetchWarning,
  };
}
