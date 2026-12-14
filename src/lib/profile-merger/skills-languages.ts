import type { LanguageItem, SkillItem } from '@/types';
import { normalizeLanguageKey, normalizeSkillCanonical } from '../profile-match-keys';
import { mergeEntriesByMatcher, mergeSourceRefs } from './primitives';

const SKILL_RANK: Record<SkillItem['proficiency'], number> = {
  foundational: 1, working: 2, proficient: 3, expert: 4,
};

const LANG_RANK: Record<LanguageItem['proficiency'], number> = {
  Elementary: 1, 'Limited Working': 2, 'Professional Working': 3,
  'Full Professional': 4, Bilingual: 5, Native: 6,
};

/** Merges skills canonically, upgrading proficiency, years, category, and casing. */
export function mergeSkills(existing: SkillItem[], incoming: SkillItem[]): SkillItem[] {
  const out: SkillItem[] = [];
  const indexByKey = new Map<string, number>();

  for (const s of existing) {
    const canon = normalizeSkillCanonical(s.name);
    if (!canon.key || indexByKey.has(canon.key)) continue;
    indexByKey.set(canon.key, out.length);
    out.push({ ...s, name: canon.display });
  }

  for (const incSkill of incoming) {
    const canon = normalizeSkillCanonical(incSkill.name);
    if (!canon.key) continue;
    const matchIdx = indexByKey.get(canon.key);
    if (matchIdx === undefined) {
      indexByKey.set(canon.key, out.length);
      out.push({ ...incSkill, name: canon.display });
      continue;
    }
    const cur = out[matchIdx]!;
    const bestProficiency =
      SKILL_RANK[incSkill.proficiency] > SKILL_RANK[cur.proficiency] ? incSkill.proficiency : cur.proficiency;
    const bestYears =
      cur.years !== undefined && incSkill.years !== undefined
        ? Math.max(cur.years, incSkill.years)
        : cur.years ?? incSkill.years;
    const bestName = canon.isAliased
      ? canon.display
      : cur.name === cur.name.toLowerCase() && incSkill.name !== incSkill.name.toLowerCase()
        ? canon.display
        : cur.name.trim() || canon.display;
    out[matchIdx] = {
      ...cur,
      name: bestName,
      category: cur.category === 'Core' && incSkill.category && incSkill.category !== 'Core' ? incSkill.category : cur.category,
      proficiency: bestProficiency,
      years: bestYears,
      sourceRefs: mergeSourceRefs(cur.sourceRefs, incSkill.sourceRefs),
    };
  }
  return out.slice(0, 200);
}

/** Merges spoken languages across locales while avoiding default-proficiency downgrades. */
export function mergeLanguages(existing: LanguageItem[], incoming: LanguageItem[]): LanguageItem[] {
  return mergeEntriesByMatcher(existing, incoming, {
    maxItems: 50,
    shouldInclude: (inc) => Boolean(normalizeLanguageKey(inc.language)),
    findMatchIndex: (out, inc) =>
      out.findIndex((l) => normalizeLanguageKey(l.language) === normalizeLanguageKey(inc.language)),
    mergeItem: (cur, incLang) => {
      const incIsDefault = !incLang.cefrLevel?.trim() && incLang.proficiency === 'Full Professional';
      const curIsDefault = !cur.cefrLevel?.trim() && cur.proficiency === 'Full Professional';
      let nextProficiency = cur.proficiency;
      if (incIsDefault && LANG_RANK[cur.proficiency] < LANG_RANK['Full Professional']) {
        nextProficiency = cur.proficiency;
      } else if (curIsDefault && incLang.cefrLevel?.trim()) {
        nextProficiency = incLang.proficiency;
      } else if (LANG_RANK[incLang.proficiency] > LANG_RANK[cur.proficiency]) {
        nextProficiency = incLang.proficiency;
      }
      return {
        ...cur,
        proficiency: nextProficiency,
        cefrLevel: cur.cefrLevel?.trim() || incLang.cefrLevel?.trim() || undefined,
        sourceRefs: mergeSourceRefs(cur.sourceRefs, incLang.sourceRefs),
      };
    },
  });
}
