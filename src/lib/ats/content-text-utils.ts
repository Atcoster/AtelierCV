import type { CareerProfile } from '@/types';

const UNICODE_BOUNDARY_PREFIX = '(?:^|[^a-zA-Z0-9\\u00C0-\\u024F])';
const UNICODE_BOUNDARY_SUFFIX = '(?:$|[^a-zA-Z0-9\\u00C0-\\u024F])';

export interface ExperienceBulletItem {
  location: string;
  text: string;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildPhraseRegex(phrase: string): RegExp {
  return new RegExp(
    `${UNICODE_BOUNDARY_PREFIX}${escapeRegex(phrase)}${UNICODE_BOUNDARY_SUFFIX}`,
    'i',
  );
}

/** Counts whitespace-delimited words in a text block. */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function isQuantifiedBullet(bullet: string): boolean {
  return /\d+(?:[.,]\d+)?%|\b\d+(?:[.,]\d+)?\s?[xX]\b|[$€£]\s?\d|\b\d+(?:[.,]\d+)?[kKmMbB]?\+?\b/.test(
    bullet,
  );
}

export function normalizeForSimilarity(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u00C0-\u024F\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function jaccardSimilarity(a: string, b: string): number {
  const wordsA = new Set(a.split(' ').filter((w) => w.length >= 2));
  const wordsB = new Set(b.split(' ').filter((w) => w.length >= 2));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let intersection = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) intersection += 1;
  }
  const union = wordsA.size + wordsB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function stripUrlsEmailsAndTechTokens(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g, ' ')
    .replace(/\b(?:Node|Next|Vue|React|D3|Nuxt|Express|Nest)\.(?:js|ts)\b/gi, ' ')
    .replace(
      /\b[A-Za-z][A-Za-z0-9]*\.(?:js|ts|jsx|tsx|py|go|rs|io|ai|dev|net|css|html|json|md|sql|FC|Boot|IO)\b/gi,
      ' ',
    )
    .replace(/\b(?:e\.g\.|i\.e\.|etc\.|vs\.|U\.S\.|M\.Sc\.|B\.Sc\.|Ph\.D\.)/gi, ' ')
    .replace(/\b\d+\.\d+(?:\.\d+)?\b/g, ' ');
}

export function extractNonEmptyExperienceBullets(profile: CareerProfile): ExperienceBulletItem[] {
  return profile.workExperience
    .flatMap((exp) =>
      exp.highlights.map((bullet) => ({
        location: `${exp.role || 'Role'} at ${exp.company || 'Company'}`,
        text: bullet.trim(),
      })),
    )
    .filter((b) => b.text.length > 0);
}

export function computeCorpusWordCount(profile: CareerProfile): number {
  const corpusParts = [
    profile.headline,
    profile.summary,
    ...profile.workExperience.flatMap((w) => [w.role, w.company, w.summary, ...w.highlights]),
    ...profile.projects.flatMap((p) => [p.name, p.summary, ...p.highlights]),
    ...(profile.keyAchievements ?? []).flatMap((a) => [a.title, a.metric, a.description]),
    ...(profile.strengths ?? []).flatMap((s) => [s.title, s.description]),
    profile.lifePhilosophy?.quote ?? '',
  ];
  return countWords(corpusParts.join(' '));
}
