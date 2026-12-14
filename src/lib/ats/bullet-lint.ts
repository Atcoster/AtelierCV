import type { CareerProfile } from '@/types';
import { CLICHE_PHRASES, WEAK_PHRASE_RULES } from './content-lexicons';

export type BulletLintFlag =
  | 'missingMetric'
  | 'weakVerb'
  | 'cliche'
  | 'repeatedVerb'
  | 'tooShort'
  | 'tooLong';

export interface BulletLintResult {
  status: 'empty' | 'strong' | 'hint';
  wordCount: number;
  flags: BulletLintFlag[];
  repeatedVerb?: string;
  repeatedCount?: number;
}

const MIN_BULLET_WORDS = 6;
const MAX_BULLET_WORDS = 45;
const REPEATED_VERB_THRESHOLD = 3;

function extractOpeningVerb(text: string): string | null {
  const cleaned = text.trim().replace(/^[-•*\d.)\s]+/, '');
  if (!cleaned) return null;
  const firstWord = cleaned.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z\u00c0-\u024f-]/gi, '');
  return firstWord && firstWord.length >= 3 ? firstWord : null;
}

/**
 * Counts how often each normalized opening verb appears across all work-experience
 * and project highlights in the CV profile.
 */
export function buildOpeningVerbFrequency(profile: CareerProfile): Map<string, number> {
  const counts = new Map<string, number>();
  const allBullets = [
    ...profile.workExperience.flatMap((exp) => exp.highlights),
    ...profile.projects.flatMap((proj) => proj.highlights),
  ];

  for (const bullet of allBullets) {
    const verb = extractOpeningVerb(bullet);
    if (!verb) continue;
    counts.set(verb, (counts.get(verb) ?? 0) + 1);
  }
  return counts;
}

/**
 * Runs deterministic live editorial bullet quality checks (length, metric presence,
 * passive weak openers, clichés, and >=3x opening-verb repetition).
 */
export function lintBulletText(
  rawText: string,
  verbFreq?: Map<string, number>,
): BulletLintResult {
  const text = rawText.trim();
  if (!text) {
    return { status: 'empty', wordCount: 0, flags: [] };
  }

  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = text.toLowerCase();
  const flags: BulletLintFlag[] = [];

  if (wordCount < MIN_BULLET_WORDS) {
    flags.push('tooShort');
  } else if (wordCount > MAX_BULLET_WORDS) {
    flags.push('tooLong');
  }

  if (!/\d/.test(text)) {
    flags.push('missingMetric');
  }

  if (WEAK_PHRASE_RULES.some((rule) => lower.includes(rule.phrase))) {
    flags.push('weakVerb');
  }

  if (CLICHE_PHRASES.some((phrase) => lower.includes(phrase))) {
    flags.push('cliche');
  }

  const openingVerb = extractOpeningVerb(text);
  const repeatedCount = openingVerb && verbFreq ? (verbFreq.get(openingVerb) ?? 0) : 0;
  if (openingVerb && repeatedCount >= REPEATED_VERB_THRESHOLD) {
    flags.push('repeatedVerb');
  }

  return {
    status: flags.length === 0 ? 'strong' : 'hint',
    wordCount,
    flags,
    ...(flags.includes('repeatedVerb') && openingVerb
      ? { repeatedVerb: openingVerb, repeatedCount }
      : {}),
  };
}
