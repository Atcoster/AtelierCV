import type { ATSCheckItem, CareerProfile } from '@/types';
import { VAGUE_SUMMARY_ADJECTIVES } from './content-lexicons';
import {
  buildPhraseRegex,
  countWords,
  type ExperienceBulletItem,
} from './content-text-utils';

export interface ReadabilityChecksResult {
  summaryCheck: ATSCheckItem;
  pronounCheck: ATSCheckItem;
  readabilityCheck: ATSCheckItem;
  readabilityLabel: string;
}

/** Runs summary specificity, first-person pronoun, and readability checks (checks 7–9). */
export function runReadabilityChecks(
  profile: CareerProfile,
  nonEmptyBullets: ExperienceBulletItem[],
  wordCount: number,
  avgBulletWords: number,
  quantifiedBulletPercent: number,
): ReadabilityChecksResult {
  // 7. Summary specificity
  const summaryText = profile.summary.trim();
  const summaryWordCount = countWords(summaryText);
  const vagueSummaryHits = VAGUE_SUMMARY_ADJECTIVES.filter((adj) =>
    buildPhraseRegex(adj).test(summaryText),
  );
  const hasConcreteSummarySignals =
    /\d/.test(summaryText) ||
    profile.skills.some((s) => summaryText.toLowerCase().includes(s.name.toLowerCase()));

  const summaryCheck: ATSCheckItem = {
    id: 'content-summary-specificity',
    category: 'readability',
    tier: 'content',
    status:
      summaryWordCount < 15
        ? 'warn'
        : vagueSummaryHits.length >= 2 && !hasConcreteSummarySignals
          ? 'fail'
          : vagueSummaryHits.length >= 2 || !hasConcreteSummarySignals
            ? 'warn'
            : 'pass',
    label: 'Summary specificity & positioning',
    detail:
      summaryWordCount < 15
        ? 'Professional summary is too brief to establish domain positioning.'
        : vagueSummaryHits.length === 0 && hasConcreteSummarySignals
          ? 'Summary pairs concrete domain skills or metrics with clear role scope.'
          : `Summary contains ${vagueSummaryHits.length} vague modifier${vagueSummaryHits.length === 1 ? '' : 's'} or lacks specific domain skills/scale.`,
    recommendation:
      vagueSummaryHits.length > 0 || !hasConcreteSummarySignals
        ? 'Anchor your summary with specific years, tools, domain scope, and verified outcomes rather than generic adjectives.'
        : undefined,
    issueSamples: vagueSummaryHits.map((v) => `Vague modifier: "${v}"`),
  };

  // 8. First-person pronoun check
  const pronounTargets = [
    { label: 'Summary', text: profile.summary },
    ...nonEmptyBullets.map((b) => ({ label: b.location, text: b.text })),
  ].filter((item) => item.text.trim().length > 0);

  const pronounSamples: string[] = [];
  let pronounHitCount = 0;
  for (const target of pronounTargets) {
    const matches = target.text.match(/(?:\bI\b|\b(?:me|my|myself|I'm|I've|I'd)\b)/g);
    if (matches && matches.length > 0) {
      pronounHitCount += matches.length;
      if (pronounSamples.length < 4) {
        pronounSamples.push(`${target.label}: "${matches[0]}"`);
      }
    }
  }

  const pronounCheck: ATSCheckItem = {
    id: 'content-first-person-pronouns',
    category: 'style',
    tier: 'content',
    status: pronounHitCount === 0 ? 'pass' : pronounHitCount <= 2 ? 'warn' : 'fail',
    label: 'Implied first-person CV voice',
    detail:
      pronounHitCount === 0
        ? 'Uses standard implied first-person CV style without "I/me/my/myself".'
        : `Detected ${pronounHitCount} first-person pronoun${pronounHitCount > 1 ? 's' : ''} (I/me/my/myself) in summary or bullets.`,
    recommendation:
      pronounHitCount > 0
        ? 'Remove first-person pronouns ("I", "my") and start directly with active verbs.'
        : undefined,
    issueSamples: pronounSamples,
  };

  // 9. Readability & scannability
  const summarySentences = summaryText
    ? summaryText.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean)
    : [];
  const avgSummarySentenceWords =
    summarySentences.length > 0
      ? summarySentences.reduce((sum, s) => sum + countWords(s), 0) / summarySentences.length
      : 0;

  let readabilityLabel = 'Balanced';
  if (wordCount < 150) {
    readabilityLabel = 'Sparse';
  } else if (avgBulletWords > 28 || avgSummarySentenceWords > 34 || wordCount > 950) {
    readabilityLabel = 'Dense';
  } else if (
    avgBulletWords >= 10 &&
    avgBulletWords <= 24 &&
    quantifiedBulletPercent >= 40 &&
    wordCount >= 220 &&
    wordCount <= 850
  ) {
    readabilityLabel = 'Crisp Executive';
  } else if (avgBulletWords > 0 && avgBulletWords < 16 && wordCount <= 650) {
    readabilityLabel = 'Concise';
  }

  const readabilityCheck: ATSCheckItem = {
    id: 'content-readability',
    category: 'readability',
    tier: 'content',
    status: readabilityLabel === 'Sparse' || readabilityLabel === 'Dense' ? 'warn' : 'pass',
    label: 'Readability & scannability',
    detail: `Scannability rated "${readabilityLabel}" (${wordCount} total words, ${avgBulletWords} avg words/bullet).`,
    recommendation:
      readabilityLabel === 'Dense'
        ? 'Break up long paragraphs and keep bullets concise for 6-second recruiter scanning.'
        : readabilityLabel === 'Sparse'
          ? 'Add more concrete experience highlights so reviewers can evaluate depth.'
          : undefined,
    issueSamples:
      readabilityLabel === 'Dense' || readabilityLabel === 'Sparse'
        ? [`Rating: ${readabilityLabel} (${wordCount} words)`]
        : [],
  };

  return { summaryCheck, pronounCheck, readabilityCheck, readabilityLabel };
}
