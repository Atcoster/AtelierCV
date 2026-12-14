import type { CareerProfile } from '@/types';
import {
  collectJobPostingNodes,
  extractStringField,
  parseJsonLdLocation,
} from '@/lib/parsers/vacancy-extractor/json-ld';
import { decodeHtmlEntities } from '@/lib/parsers/vacancy-extractor/text-utils';
import { sanitizePlainText, stripHtmlTags } from '@/lib/security';
import { INDUSTRY_HINTS } from './vacancy-lexicons';

export function extractFromHtml(html: string): {
  titleHint: string;
  companyHint: string;
  locationHint: string;
  text: string;
} {
  let titleHint = '';
  let companyHint = '';
  let locationHint = '';
  let structuredDesc = '';

  const jsonLdMatches = html.matchAll(
    /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  const jobNodes: Array<Record<string, unknown>> = [];
  for (const match of jsonLdMatches) {
    const rawJson = (match[1] ?? '').trim().replace(/^<!--/, '').replace(/-->$/, '').trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      collectJobPostingNodes(parsed, jobNodes);
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  for (const job of jobNodes) {
    if (!titleHint) {
      titleHint = sanitizePlainText(
        extractStringField(job.title) || extractStringField(job.name),
        180,
      );
    }
    if (!companyHint) {
      companyHint = sanitizePlainText(extractStringField(job.hiringOrganization), 140);
    }
    if (!locationHint) {
      locationHint = sanitizePlainText(parseJsonLdLocation(job), 120);
    }
    if (!structuredDesc && typeof job.description === 'string') {
      structuredDesc = sanitizePlainText(
        stripHtmlTags(decodeHtmlEntities(job.description)),
        20_000,
      );
    }
  }

  if (!titleHint) {
    const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
    titleHint = sanitizePlainText(decodeHtmlEntities(titleTag), 180);
  }

  const strippedHtml = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, ' ');
  const bodyText = sanitizePlainText(decodeHtmlEntities(stripHtmlTags(strippedHtml)), 30_000);

  return {
    titleHint,
    companyHint,
    locationHint,
    text: structuredDesc && structuredDesc.length > 150 ? structuredDesc : bodyText,
  };
}

export function detectSeniority(text: string, title: string): string {
  const combined = `${title} ${text.slice(0, 1200)}`;
  if (/\b(vp|vice president|chief|cxo|cto|cpo|ceo|director|head of)\b/i.test(combined)) {
    return 'Executive / Director';
  }
  if (/\b(principal|distinguished|fellow)\b/i.test(combined)) return 'Principal';
  if (/\b(staff)\b/i.test(combined)) return 'Staff';
  if (/\b(lead|manager|tech lead)\b/i.test(combined)) return 'Lead / Manager';
  if (/\b(senior|sr\.?)\b/i.test(combined)) return 'Senior';
  if (/\b(mid-level|intermediate)\b/i.test(combined)) return 'Mid-level';
  if (/\b(junior|jr\.?|entry[- ]level|associate|graduate|intern)\b/i.test(combined)) {
    return 'Junior / Entry';
  }
  return 'Mid to Senior';
}

export function detectIndustry(text: string): string {
  for (const hint of INDUSTRY_HINTS) {
    if (hint.regex.test(text)) return hint.industry;
  }
  return 'Technology & Digital Services';
}

export function splitSections(rawText: string) {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const responsibilities: string[] = [];
  const qualifications: string[] = [];
  const preferredLines: string[] = [];
  let mode: 'general' | 'resp' | 'req' | 'pref' = 'general';

  for (const line of lines) {
    if (/^(responsibilities|what you['’]?ll do|the role|key duties|your impact)/i.test(line)) {
      mode = 'resp';
      continue;
    }
    if (/^(requirements|qualifications|what we['’]?re looking for|must have|minimum qualifications|about you)/i.test(line)) {
      mode = 'req';
      continue;
    }
    if (/^(nice to have|preferred|bonus|plus|desired)/i.test(line)) {
      mode = 'pref';
      continue;
    }

    const clean = line.replace(/^\s*(?:[-•●▪◦*]|\d+[.)])\s+/, '').trim();
    if (clean.length < 10) continue;

    if (mode === 'resp') responsibilities.push(clean);
    else if (mode === 'req') qualifications.push(clean);
    else if (mode === 'pref') preferredLines.push(clean);
  }

  return { responsibilities, qualifications, preferredLines };
}

export function matchesSkillTerm(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startsWithWordChar = /^[a-zA-Z0-9]/.test(term);
  const endsWithWordChar = /[a-zA-Z0-9]$/.test(term);
  const prefix = startsWithWordChar ? '(?:^|[^a-zA-Z0-9])' : '(?:^|[\\s,;/|(\\[{:"\'•-])';
  const suffix = endsWithWordChar
    ? '(?:$|[^a-zA-Z0-9+#])'
    : '(?:$|[\\s,;/|)\\]}:."\'!?•-])';
  const regex = new RegExp(`${prefix}${escaped}${suffix}`, 'i');
  return regex.test(text);
}

export function extractMatchingTerms(text: string, dictionary: string[]): string[] {
  const found: string[] = [];
  for (const term of dictionary) {
    if (matchesSkillTerm(text, term)) {
      found.push(term);
    }
  }
  return found;
}

export function checkProfileMatch(term: string, profile?: CareerProfile | null): boolean | undefined {
  if (!profile) return undefined;
  const hay = [
    profile.headline,
    profile.summary,
    ...profile.skills.map((s) => s.name),
    ...profile.workExperience.flatMap((w) => [w.role, w.summary, ...w.highlights, ...w.technologies]),
    ...profile.projects.flatMap((p) => [p.name, p.summary, ...p.technologies]),
    ...profile.certifications.map((c) => c.name),
  ]
    .join(' ')
    .toLowerCase();

  const words = term.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  if (words.length === 0) return hay.includes(term.toLowerCase());
  return words.every((w) => hay.includes(w));
}
