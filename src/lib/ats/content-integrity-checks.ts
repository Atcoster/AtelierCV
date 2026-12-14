import type { ATSCheckItem, CareerProfile } from '@/types';
import { COMMON_CV_TYPOS } from './content-lexicons';
import {
  jaccardSimilarity,
  normalizeForSimilarity,
  stripUrlsEmailsAndTechTokens,
  type ExperienceBulletItem,
} from './content-text-utils';

export interface IntegrityChecksResult {
  skillsCheck: ATSCheckItem;
  duplicateCheck: ATSCheckItem;
  spellingCheck: ATSCheckItem;
}

/** Runs skills inventory balance, duplicate bullets, and spelling checks (checks 10, 12, 13). */
export function runIntegrityChecks(
  profile: CareerProfile,
  nonEmptyBullets: ExperienceBulletItem[],
): IntegrityChecksResult {
  // 10. Skills balance & grouping (5-26 skills without bloat)
  const skillNamesLower = profile.skills.map((s) => s.name.trim().toLowerCase()).filter(Boolean);
  const duplicateSkills = skillNamesLower.filter(
    (name, idx) => skillNamesLower.indexOf(name) !== idx,
  );
  const skillCount = profile.skills.length;

  const skillsCheck: ATSCheckItem = {
    id: 'content-skills-balance',
    category: 'structure',
    tier: 'content',
    status:
      skillCount === 0
        ? 'fail'
        : skillCount >= 5 && skillCount <= 26 && duplicateSkills.length === 0
          ? 'pass'
          : 'warn',
    label: 'Skills inventory balance',
    detail:
      skillCount === 0
        ? 'No skills listed in the profile.'
        : `${skillCount} skills listed (target 5–26 focused, non-duplicate skills).`,
    recommendation:
      skillCount < 5
        ? 'Add core verified tools and domain competencies (aim for 5–26).'
        : skillCount > 26
          ? 'Trim peripheral or redundant skills to keep your skills inventory focused (≤ 26).'
          : duplicateSkills.length > 0
            ? `Remove duplicate skill entries (${duplicateSkills.slice(0, 3).join(', ')}).`
            : undefined,
    issueSamples:
      duplicateSkills.length > 0
        ? duplicateSkills.slice(0, 3).map((d) => `Duplicate skill: ${d}`)
        : skillCount < 5 || skillCount > 26
          ? [`${skillCount} skills listed`]
          : [],
  };

  // 12. Duplicate bullet / near-identical phrase detection
  const allBulletsForDup = [
    ...nonEmptyBullets.map((b) => ({ ...b, norm: normalizeForSimilarity(b.text) })),
    ...profile.projects.flatMap((p) =>
      p.highlights
        .filter((h) => h.trim().length > 0)
        .map((h) => ({
          location: `Project: ${p.name}`,
          text: h.trim(),
          norm: normalizeForSimilarity(h),
        })),
    ),
  ].filter((b) => b.norm.split(' ').length >= 4);

  const duplicateSamples: string[] = [];
  for (let i = 0; i < allBulletsForDup.length; i += 1) {
    for (let j = i + 1; j < allBulletsForDup.length; j += 1) {
      const a = allBulletsForDup[i]!;
      const b = allBulletsForDup[j]!;
      if (a.norm === b.norm || jaccardSimilarity(a.norm, b.norm) >= 0.8) {
        if (duplicateSamples.length < 4) {
          duplicateSamples.push(`Near-duplicate: "${b.text.slice(0, 64)}"`);
        }
      }
    }
  }

  const duplicateCheck: ATSCheckItem = {
    id: 'content-duplicate-bullets',
    category: 'brevity',
    tier: 'content',
    status:
      duplicateSamples.length === 0
        ? 'pass'
        : duplicateSamples.length === 1
          ? 'warn'
          : 'fail',
    label: 'Duplicate & repetitive bullet check',
    detail:
      duplicateSamples.length === 0
        ? 'All experience and project bullets communicate distinct contributions.'
        : `Detected ${duplicateSamples.length} duplicate or near-identical bullet pair${duplicateSamples.length > 1 ? 's' : ''}.`,
    recommendation:
      duplicateSamples.length > 0
        ? 'Consolidate or differentiate repeated bullets so every line adds unique evidence.'
        : undefined,
    issueSamples: duplicateSamples,
  };

  // 13. Spelling / doubled-word / typo check
  const spellingTargets = [
    { label: 'Headline', text: profile.headline },
    { label: 'Summary', text: profile.summary },
    ...profile.workExperience.flatMap((w) => [
      { label: `${w.role} (${w.company})`, text: w.summary },
      ...w.highlights.map((h) => ({ label: `${w.role} (${w.company})`, text: h })),
    ]),
    ...profile.projects.flatMap((p) => [
      { label: `Project: ${p.name}`, text: p.summary },
      ...p.highlights.map((h) => ({ label: `Project: ${p.name}`, text: h })),
    ]),
    ...(profile.keyAchievements ?? []).map((a) => ({
      label: `Achievement: ${a.title}`,
      text: `${a.title} ${a.description}`,
    })),
    ...(profile.strengths ?? []).map((s) => ({
      label: `Strength: ${s.title}`,
      text: `${s.title} ${s.description}`,
    })),
  ].filter((t) => t.text.trim().length > 0);

  const spellingSamples: string[] = [];
  for (const target of spellingTargets) {
    const cleaned = stripUrlsEmailsAndTechTokens(target.text);
    const doubledMatch = cleaned.match(/\b([a-zA-Z\u00C0-\u024F]{2,})\s+\1\b/i);
    if (doubledMatch) {
      spellingSamples.push(`Doubled word "${doubledMatch[0]}" in ${target.label}`);
    }
    const spacingMatch = cleaned.match(/[a-zA-Z],[a-zA-Z]{2,}|[a-z]{2,}\.[A-Z][a-z]+/);
    if (spacingMatch) {
      spellingSamples.push(`Missing space "${spacingMatch[0]}" in ${target.label}`);
    }
    for (const typo of COMMON_CV_TYPOS) {
      if (typo.pattern.test(cleaned)) {
        spellingSamples.push(`Typo "${typo.wrong}" → "${typo.correct}" in ${target.label}`);
      }
    }
  }
  const uniqueSpellingSamples = Array.from(new Set(spellingSamples)).slice(0, 6);

  const spellingCheck: ATSCheckItem = {
    id: 'content-spelling',
    category: 'formatting',
    tier: 'content',
    status:
      uniqueSpellingSamples.length === 0
        ? 'pass'
        : uniqueSpellingSamples.length <= 2
          ? 'warn'
          : 'fail',
    label: 'Spelling, spacing & doubled-word check',
    detail:
      uniqueSpellingSamples.length === 0
        ? 'No doubled words, punctuation spacing slips, or common CV typos detected.'
        : `Flagged ${uniqueSpellingSamples.length} potential spelling or punctuation issue${uniqueSpellingSamples.length > 1 ? 's' : ''}.`,
    recommendation:
      uniqueSpellingSamples.length > 0
        ? 'Proofread flagged tokens and fix spacing or doubled words before exporting.'
        : undefined,
    issueSamples: uniqueSpellingSamples,
  };

  return { skillsCheck, duplicateCheck, spellingCheck };
}
