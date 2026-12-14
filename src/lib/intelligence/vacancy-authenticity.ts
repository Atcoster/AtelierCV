import {
  AuthenticityAssessmentSchema,
  type AuthenticityAssessment,
} from '@/types';
import {
  BUZZWORD_SIGNALS,
  COMPENSATION_BAND_REGEX,
  KNOWN_TECHNICAL_SKILLS,
} from './vacancy-lexicons';
import { extractMatchingTerms, matchesSkillTerm, splitSections } from './vacancy-parser';

export const JOB_AUTHENTICITY_DISCLAIMER =
  'Heuristic listing-quality estimate based solely on posting text — not verification of employer intent.' as const;

/** Evaluates posting clarity, specificity, and red/green flags from vacancy text. */
export function assessJobAuthenticity(
  rawDescription: string,
  jobTitle: string,
  companyName: string,
): AuthenticityAssessment {
  const text = rawDescription.trim();
  const title = jobTitle.trim();
  const company = companyName.trim();
  const combined = `${title}\n${text}`;
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const greenFlags: string[] = [];
  const redFlags: string[] = [];

  const { responsibilities, qualifications, preferredLines } = splitSections(text);
  const bulletLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^(?:[-•●▪◦*]|\d+[.)])\s+/.test(l) && l.length >= 16);

  const concreteDeliverablesCount =
    responsibilities.length > 0 ? responsibilities.length : bulletLines.length;

  if (concreteDeliverablesCount >= 2) {
    greenFlags.push(
      `Lists ${concreteDeliverablesCount} concrete responsibilities or deliverables.`,
    );
  }

  const matchedTech = extractMatchingTerms(text, KNOWN_TECHNICAL_SKILLS);
  const preferredJoined = preferredLines.join(' ');
  const mandatoryTech = matchedTech.filter(
    (skill) => !preferredJoined || !matchesSkillTerm(preferredJoined, skill),
  );
  if (matchedTech.length >= 3) {
    greenFlags.push(
      `Names ${matchedTech.length} specific technical or domain skills (${matchedTech.slice(0, 4).join(', ')}).`,
    );
  }

  const hasLocationOrMode =
    /\b(remote|hybrid|on[- ]?site|onsite)\b/i.test(text) ||
    /\b(?:Location|Based in|Office|Headquarters)[:\s]+[A-Za-z]/i.test(text);
  if (hasLocationOrMode) {
    greenFlags.push('States explicit work mode (remote/hybrid/on-site) or office location.');
  }

  if (COMPENSATION_BAND_REGEX.test(text)) {
    greenFlags.push('Includes a transparent salary or compensation band.');
  }

  const yearsMatches = Array.from(
    combined.matchAll(/(\d{1,2})\s*(?:\+|[-–—to]+\s*(\d{1,2}))?\s*\+?\s*years?(?:\s+of)?\s+(?:experience|exp)/gi),
  );
  const requiredYearsNumbers = yearsMatches
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n));
  const maxRequiredYears =
    requiredYearsNumbers.length > 0 ? Math.max(...requiredYearsNumbers) : null;
  const minRequiredYears =
    requiredYearsNumbers.length > 0 ? Math.min(...requiredYearsNumbers) : null;

  const isJuniorOrEntryTitle = /\b(junior|jr\.?|entry[- ]level|intern|internship|graduate|trainee|apprentice)\b/i.test(
    title,
  );
  const isSeniorOrExecutiveTitle = /\b(staff|principal|director|vp|vice president|head of|chief)\b/i.test(
    title,
  );
  const hasContradictoryYears =
    (isJuniorOrEntryTitle && maxRequiredYears !== null && maxRequiredYears >= 5) ||
    (isSeniorOrExecutiveTitle &&
      maxRequiredYears !== null &&
      maxRequiredYears <= 1 &&
      minRequiredYears !== null);

  if (requiredYearsNumbers.length > 0 && !hasContradictoryYears) {
    greenFlags.push('Specifies a realistic experience band aligned with role seniority.');
  }

  if (wordCount < 70) {
    redFlags.push(
      `Very thin posting (${wordCount} words) with insufficient detail to evaluate role scope.`,
    );
  }

  const buzzwordHits = BUZZWORD_SIGNALS.filter((bw) =>
    new RegExp(`\\b${bw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(combined),
  );
  if (buzzwordHits.length >= 2 || (buzzwordHits.length >= 1 && wordCount < 110)) {
    redFlags.push(
      `High buzzword density (${buzzwordHits.slice(0, 4).join(', ')}) instead of concrete role outcomes.`,
    );
  }

  if (hasContradictoryYears) {
    redFlags.push(
      `Contradictory seniority signal: "${title}" paired with ${maxRequiredYears}+ years requirement.`,
    );
  }

  const reqToolListCount = qualifications
    .join(', ')
    .split(/[,;/|•]/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 32).length;
  if (mandatoryTech.length > 20 || reqToolListCount > 24) {
    redFlags.push(
      `Unicorn laundry list (${Math.max(mandatoryTech.length, reqToolListCount)} mandatory tools/items) for a single role.`,
    );
  }

  const hasGenericFiller = /\b(other duties as assigned|various duties as needed|and other tasks as required)\b/i.test(
    text,
  );
  if (hasGenericFiller && concreteDeliverablesCount < 3) {
    redFlags.push(
      'Relies on generic filler ("other duties as assigned") with few concrete deliverables.',
    );
  }

  if (/^(confidential|stealth|undisclosed|target company)$/i.test(company) && wordCount < 100) {
    redFlags.push('Undisclosed or placeholder employer combined with minimal role detail.');
  }

  const rawScore = 62 + greenFlags.length * 8 - redFlags.length * 16;
  const score = Math.max(5, Math.min(98, rawScore));

  const riskLevel: AuthenticityAssessment['riskLevel'] =
    redFlags.length >= 3 || score < 45
      ? 'elevated'
      : redFlags.length >= 1 || score < 70
        ? 'moderate'
        : 'low';

  return AuthenticityAssessmentSchema.parse({
    score,
    riskLevel,
    disclaimer: JOB_AUTHENTICITY_DISCLAIMER,
    greenFlags,
    redFlags,
  });
}
