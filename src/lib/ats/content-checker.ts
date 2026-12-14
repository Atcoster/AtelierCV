import type { ATSCheckItem, CareerProfile, CVContentMetrics } from '@/types';
import { runBulletChecks } from './content-bullet-checks';
import { runIntegrityChecks } from './content-integrity-checks';
import { runReadabilityChecks } from './content-readability-checks';
import { runStyleChecks } from './content-style-checks';
import {
  computeCorpusWordCount,
  countWords,
  extractNonEmptyExperienceBullets,
} from './content-text-utils';

export { countWords };

export interface ContentAnalysisResult {
  checks: ATSCheckItem[];
  metrics: Omit<CVContentMetrics, 'passedChecks' | 'totalChecks'>;
  weakVerbFindings: Array<{ location: string; phrase: string; suggestion: string }>;
}

/** Evaluates 13 CV writing-craft and content quality checks without altering factual claims. */
export function analyzeCvContentQuality(
  profile: CareerProfile,
  totalWordCount?: number,
): ContentAnalysisResult {
  const nonEmptyBullets = extractNonEmptyExperienceBullets(profile);
  const bulletCount = nonEmptyBullets.length;
  const wordCount = totalWordCount ?? computeCorpusWordCount(profile);

  const style = runStyleChecks(profile);
  const bullets = runBulletChecks(profile, nonEmptyBullets);
  const readability = runReadabilityChecks(
    profile,
    nonEmptyBullets,
    wordCount,
    bullets.avgBulletWords,
    bullets.quantifiedBulletPercent,
  );
  const integrity = runIntegrityChecks(profile, nonEmptyBullets);

  const checks: ATSCheckItem[] = [
    ...style.checks,
    bullets.quantCheck,
    bullets.actionCheck,
    bullets.lengthCheck,
    readability.summaryCheck,
    readability.pronounCheck,
    readability.readabilityCheck,
    integrity.skillsCheck,
    bullets.densityCheck,
    integrity.duplicateCheck,
    integrity.spellingCheck,
  ];

  return {
    checks,
    metrics: {
      wordCount,
      bulletCount,
      quantifiedBulletPercent: bullets.quantifiedBulletPercent,
      avgBulletWords: bullets.avgBulletWords,
      clichesFound: style.clichesFound,
      repeatedWords: style.repeatedWords,
      weakVerbsFound: style.weakVerbsFound,
      readabilityLabel: readability.readabilityLabel,
    },
    weakVerbFindings: style.weakVerbFindings,
  };
}
