import type { ATSCheckItem, CareerProfile } from '@/types';
import { STRONG_ACTION_VERBS } from './content-action-verbs';
import {
  countWords,
  isQuantifiedBullet,
  type ExperienceBulletItem,
} from './content-text-utils';

export interface BulletChecksResult {
  quantCheck: ATSCheckItem;
  actionCheck: ATSCheckItem;
  lengthCheck: ATSCheckItem;
  densityCheck: ATSCheckItem;
  quantifiedBulletPercent: number;
  avgBulletWords: number;
}

/** Runs quantification, action-verb opening, bullet length, and achievement density checks (checks 4, 5, 6, 11). */
export function runBulletChecks(
  profile: CareerProfile,
  nonEmptyBullets: ExperienceBulletItem[],
): BulletChecksResult {
  const bulletCount = nonEmptyBullets.length;

  // 4. Quantification ratio
  const quantifiedBullets = nonEmptyBullets.filter((b) => isQuantifiedBullet(b.text));
  const unquantifiedBullets = nonEmptyBullets.filter((b) => !isQuantifiedBullet(b.text));
  const quantifiedBulletPercent =
    bulletCount > 0 ? Math.round((quantifiedBullets.length / bulletCount) * 100) : 0;

  const quantCheck: ATSCheckItem = {
    id: 'content-quantification',
    category: 'impact',
    tier: 'content',
    status:
      bulletCount === 0
        ? 'fail'
        : quantifiedBulletPercent >= 40
          ? 'pass'
          : quantifiedBulletPercent >= 15
            ? 'warn'
            : 'fail',
    label: 'Quantified impact ratio',
    detail:
      bulletCount === 0
        ? 'No experience bullets found to evaluate quantification.'
        : `${quantifiedBulletPercent}% of experience bullets (${quantifiedBullets.length}/${bulletCount}) include measurable metrics or figures (target ≥ 40%).`,
    recommendation:
      quantifiedBulletPercent < 40
        ? 'Add verifiable metrics (%, $, €, £, latency, scale, or team size) to more bullets without inventing figures.'
        : undefined,
    issueSamples: unquantifiedBullets
      .slice(0, 3)
      .map((b) => `${b.location}: "${b.text.slice(0, 72)}${b.text.length > 72 ? '...' : ''}"`),
  };

  // 5. Action-verb bullet openings
  const nonActionBullets: ExperienceBulletItem[] = [];
  let actionStartCount = 0;
  for (const b of nonEmptyBullets) {
    const firstWordMatch = b.text
      .replace(/^[-•●▪◦*]\s*/, '')
      .match(/^([a-zA-Z\u00C0-\u024F-]+)/);
    const firstWord = (firstWordMatch?.[1] ?? '').toLowerCase();
    if (firstWord && STRONG_ACTION_VERBS.has(firstWord)) {
      actionStartCount += 1;
    } else {
      nonActionBullets.push(b);
    }
  }
  const actionVerbPercent =
    bulletCount > 0 ? Math.round((actionStartCount / bulletCount) * 100) : 0;

  const actionCheck: ATSCheckItem = {
    id: 'content-action-verbs',
    category: 'impact',
    tier: 'content',
    status:
      bulletCount === 0
        ? 'fail'
        : actionVerbPercent >= 70
          ? 'pass'
          : actionVerbPercent >= 45
            ? 'warn'
            : 'fail',
    label: 'Action-verb bullet openings',
    detail:
      bulletCount === 0
        ? 'No experience bullets to check opening verbs.'
        : `${actionStartCount} of ${bulletCount} bullets (${actionVerbPercent}%) open with a strong active verb.`,
    recommendation:
      actionVerbPercent < 70
        ? 'Begin each bullet with a decisive action verb (e.g., Built, Led, Reduced, Automated, Designed).'
        : undefined,
    issueSamples: nonActionBullets
      .slice(0, 3)
      .map((b) => `"${b.text.slice(0, 68)}${b.text.length > 68 ? '...' : ''}"`),
  };

  // 6. Bullet length discipline (5-32 words per bullet)
  const bulletLengths = nonEmptyBullets.map((b) => ({ ...b, words: countWords(b.text) }));
  const totalBulletWords = bulletLengths.reduce((sum, b) => sum + b.words, 0);
  const avgBulletWords =
    bulletCount > 0 ? Math.round((totalBulletWords / bulletCount) * 10) / 10 : 0;
  const outlierBullets = bulletLengths.filter((b) => b.words < 5 || b.words > 32);

  const lengthCheck: ATSCheckItem = {
    id: 'content-bullet-length',
    category: 'brevity',
    tier: 'content',
    status:
      bulletCount === 0
        ? 'fail'
        : outlierBullets.length === 0 || outlierBullets.length / bulletCount <= 0.2
          ? 'pass'
          : outlierBullets.length / bulletCount <= 0.5
            ? 'warn'
            : 'fail',
    label: 'Bullet length discipline',
    detail:
      bulletCount === 0
        ? 'No experience bullets present.'
        : `Average bullet length is ${avgBulletWords} words (${outlierBullets.length} outside the 5–32 word sweet spot).`,
    recommendation:
      outlierBullets.length > 0
        ? 'Keep bullets between 5 and 32 words—expand cryptic fragments and split multi-sentence walls of text.'
        : undefined,
    issueSamples: outlierBullets
      .slice(0, 3)
      .map((b) => `${b.words} words: "${b.text.slice(0, 60)}${b.text.length > 60 ? '...' : ''}"`),
  };

  // 11. Quantified achievement density
  const explicitMetricsCount = profile.workExperience.reduce(
    (sum, w) => sum + w.metrics.filter((m) => m.trim().length > 0).length,
    0,
  );
  const keyAchievementsCount = (profile.keyAchievements ?? []).filter((a) =>
    a.title.trim().length > 0,
  ).length;
  const totalAchievementSignals = Math.max(
    explicitMetricsCount + keyAchievementsCount,
    quantifiedBullets.length + keyAchievementsCount,
  );

  const densityCheck: ATSCheckItem = {
    id: 'content-achievement-density',
    category: 'impact',
    tier: 'content',
    status:
      totalAchievementSignals >= 3 ? 'pass' : totalAchievementSignals >= 1 ? 'warn' : 'fail',
    label: 'Quantified achievement density',
    detail: `${totalAchievementSignals} measurable achievement signals (${explicitMetricsCount} role metrics, ${quantifiedBullets.length} quantified bullets, ${keyAchievementsCount} key achievements).`,
    recommendation:
      totalAchievementSignals < 3
        ? 'Surface at least 3 verified metrics across your roles or Key Achievements section.'
        : undefined,
    issueSamples:
      totalAchievementSignals < 3
        ? [`Only ${totalAchievementSignals} measurable achievement signal(s) found`]
        : [],
  };

  return {
    quantCheck,
    actionCheck,
    lengthCheck,
    densityCheck,
    quantifiedBulletPercent,
    avgBulletWords,
  };
}
