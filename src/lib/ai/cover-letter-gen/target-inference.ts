import type { CareerProfile } from '@/types';
import { DEFAULT_LOCALE, normalizeLocale, type AppLocale } from '@/lib/i18n';
import { DETERMINISTIC_COPY } from './copy-registry';
import type { InferredTargetResult } from './types';

function cleanExtractedLabel(raw: string, maxLen = 80): string {
  return raw
    .replace(/^[\s\-–—:|"'`•*]+/, '')
    .replace(/[\s\-–—:|"'`.,;!?•*]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Automatically infers target company & role title from a linked CV's target fields,
 * pasted job description text, or profile headline so users can generate with 1 click.
 */
export function inferTargetFromTextOrCv(input: {
  jobDescription?: string;
  cvTargetCompany?: string;
  cvTargetRole?: string;
  profileHeadline?: string;
  locale?: AppLocale;
}): InferredTargetResult {
  const text = (input.jobDescription ?? '').slice(0, 6000);
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let companyName = cleanExtractedLabel(input.cvTargetCompany ?? '');
  let inferredCompany = Boolean(companyName);

  if (!companyName && text) {
    const labeledCompany = text.match(
      /(?:^|\n)\s*(?:company|organization|employer|organisation)\s*[:\-]\s*([^\n]{2,80})/i,
    );
    if (labeledCompany?.[1]) {
      companyName = cleanExtractedLabel(labeledCompany[1]);
      inferredCompany = Boolean(companyName);
    }
  }

  if (!companyName && text) {
    const aboutMatch = text.match(
      /(?:^|\n)\s*(?:about|join)\s+([A-Z][A-Za-z0-9&.'’\- ]{1,48}?)(?:[\n,.!:;]|\s+(?:is|are|we|builds?|creates?|helps?|connects?)\b)/,
    );
    if (aboutMatch?.[1]) {
      const candidate = cleanExtractedLabel(aboutMatch[1], 56);
      if (!/^(the role|this role|the team|us|the position|the job|the company)$/i.test(candidate)) {
        companyName = candidate;
        inferredCompany = Boolean(companyName);
      }
    }
  }

  if (!companyName && text) {
    const hiringMatch = text.match(
      /\b([A-Z][A-Za-z0-9&.'’\-]{1,30}(?:\s+[A-Z][A-Za-z0-9&.'’\-]{1,24}){0,2})\s+is\s+(?:hiring|looking for|seeking|recruiting)\b/,
    );
    if (hiringMatch?.[1]) {
      const candidate = cleanExtractedLabel(hiringMatch[1], 56);
      if (!/^(our team|this role|the team|we|the company)$/i.test(candidate)) {
        companyName = candidate;
        inferredCompany = Boolean(companyName);
      }
    }
  }

  if (!companyName && lines.length > 0) {
    const atLine = lines[0]!.match(/\bat\s+([A-Z][A-Za-z0-9&.'’\- ]{1,50})$/);
    if (atLine?.[1]) {
      companyName = cleanExtractedLabel(atLine[1], 56);
      inferredCompany = Boolean(companyName);
    }
  }

  let roleTitle = cleanExtractedLabel(input.cvTargetRole ?? '');
  let inferredRole = Boolean(roleTitle);

  if (!roleTitle && text) {
    const labeledRole = text.match(
      /(?:^|\n)\s*(?:role|position|job title|title)\s*[:\-]\s*([^\n]{2,90})/i,
    );
    if (labeledRole?.[1]) {
      roleTitle = cleanExtractedLabel(labeledRole[1], 90);
      inferredRole = Boolean(roleTitle);
    }
  }

  if (!roleTitle && text) {
    const hiringRole = text.match(
      /\b(?:hiring|looking for|seeking|recruiting)\s+(?:an?\s+)?([A-Z][A-Za-z0-9/+&.,\- ]{2,68}?)(?:\s+(?:to|who|with|in|at|for)\b|[\n.!?;])/,
    );
    if (hiringRole?.[1]) {
      roleTitle = cleanExtractedLabel(hiringRole[1], 80);
      inferredRole = Boolean(roleTitle);
    }
  }

  if (!roleTitle && lines.length > 0) {
    const firstLine = lines[0]!;
    const cleanedFirst = cleanExtractedLabel(
      firstLine.replace(/\s+(?:at|@|\||—|–|-)\s+[A-Z].*$/, ''),
      80,
    );
    if (
      cleanedFirst.length >= 4 &&
      cleanedFirst.length <= 72 &&
      !/^(about|we are|join|overview|description|responsibilities)/i.test(cleanedFirst)
    ) {
      roleTitle = cleanedFirst;
      inferredRole = Boolean(roleTitle);
    }
  }

  if (!roleTitle && input.profileHeadline?.trim()) {
    roleTitle = cleanExtractedLabel(input.profileHeadline, 90);
    inferredRole = Boolean(roleTitle);
  }

  const copy = DETERMINISTIC_COPY[normalizeLocale(input.locale ?? DEFAULT_LOCALE)];

  return {
    companyName: companyName || copy.defaultCompany,
    roleTitle: roleTitle || copy.defaultRole,
    inferredCompany,
    inferredRole,
  };
}

/** Extracts up to 5 profile skill names mentioned inside the pasted job description. */
export function extractMatchingProfileSkillsFromJob(
  profile: CareerProfile,
  jobDescription?: string,
): string[] {
  if (!jobDescription?.trim()) return [];
  const jdLower = jobDescription.toLowerCase();
  return profile.skills
    .map((s) => s.name.trim())
    .filter((name) => name.length >= 2 && jdLower.includes(name.toLowerCase()))
    .slice(0, 5);
}
