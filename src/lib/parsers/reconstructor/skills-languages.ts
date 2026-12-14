import type { LanguageItem, SkillItem, SourceType, WorkExperienceItem } from '@/types';
import { makeId, makeSourceRef, stripBulletPrefix } from './helpers';
import { PROFICIENCY_ONLY_REGEX } from './patterns';

export function parseSkillsLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): SkillItem[] {
  const skills: SkillItem[] = [];
  const seen = new Set<string>();

  for (const raw of lines) {
    const line = stripBulletPrefix(raw.trim());
    if (!line) continue;

    let category = 'Core';
    let content = line;
    const colonIdx = line.indexOf(':');
    if (colonIdx > 1 && colonIdx < 32) {
      category = line.slice(0, colonIdx).trim();
      content = line.slice(colonIdx + 1).trim();
    }

    const tokens = content
      .split(/[,|•·;/]/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && t.length <= 55);

    for (const token of tokens) {
      const norm = token.toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      skills.push({
        id: makeId('sk'),
        name: token,
        category,
        proficiency: 'proficient',
        sourceRefs: [makeSourceRef(sourceType, fileName, 'skills', token, 0.9)],
      });
    }
  }

  return skills;
}

export function appendWorkTechSkills(
  skills: SkillItem[],
  workExperience: WorkExperienceItem[],
  sourceType: SourceType,
  fileName?: string,
): void {
  const seenSkillNames = new Set(skills.map((s) => s.name.trim().toLowerCase()));
  for (const role of workExperience) {
    for (const tech of role.technologies) {
      const key = tech.trim().toLowerCase();
      if (!key || seenSkillNames.has(key)) continue;
      seenSkillNames.add(key);
      skills.push({
        id: makeId('sk'),
        name: tech,
        category: 'Technical',
        proficiency: 'proficient',
        sourceRefs: [makeSourceRef(sourceType, fileName, 'workExperience', tech, 0.84)],
      });
    }
  }
}

function detectLanguageProficiency(text: string): {
  proficiency: LanguageItem['proficiency'];
  cefrLevel?: string;
} {
  const cefrMatch = text.match(/\b(A1|A2|B1|B2|C1|C2)\b/i);
  let proficiency: LanguageItem['proficiency'] = 'Full Professional';
  if (/native|mother tongue|muttersprache|natif|nativo|nativa|moedertaal/i.test(text)) {
    proficiency = 'Native';
  } else if (/bilingual|zweisprachig|bilingue|bilingüe|tweetalig|c2/i.test(text)) {
    proficiency = 'Bilingual';
  } else if (/full professional|profesional completa|volledige professionele|professionnelle complète|fluent|fließend|verhandlungssicher|courant|fluido|vloeiend|c1/i.test(text)) {
    proficiency = 'Full Professional';
  } else if (/limited|básica limitada|beperkte|professionnelle limitée|basic|grundkenntnisse|notions|básico|a2/i.test(text)) {
    proficiency = 'Limited Working';
  } else if (/working|básica profesional|professionele werkvaardigheid|conversational|intermediate|berufserfahren|b2|b1/i.test(text)) {
    proficiency = 'Professional Working';
  } else if (/elementary|elemental|elementaire|beginner|anfänger|débutant|a1/i.test(text)) {
    proficiency = 'Elementary';
  }
  return { proficiency, cefrLevel: cefrMatch?.[1]?.toUpperCase() };
}

export function parseLanguageLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): LanguageItem[] {
  const items: LanguageItem[] = [];
  const rawTokens = lines
    .flatMap((l) => stripBulletPrefix(l.trim()).split(/[,;|•]/))
    .map((s) => s.trim())
    .filter(Boolean);

  for (let i = 0; i < rawTokens.length; i += 1) {
    const entry = rawTokens[i]!;
    if (PROFICIENCY_ONLY_REGEX.test(entry) && items.length > 0) {
      const prev = items[items.length - 1]!;
      const detected = detectLanguageProficiency(entry);
      prev.proficiency = detected.proficiency;
      if (detected.cefrLevel) prev.cefrLevel = detected.cefrLevel;
      continue;
    }

    let combined = entry;
    const nextToken = rawTokens[i + 1];
    if (nextToken && PROFICIENCY_ONLY_REGEX.test(nextToken)) {
      combined = `${entry} (${nextToken})`;
      i += 1;
    }

    const { proficiency, cefrLevel } = detectLanguageProficiency(combined);
    const languageName = combined
      .replace(/\(.*?\)/g, '')
      .replace(/[-–—:].*$/, '')
      .replace(
        /\b(native|bilingual|fluent|full professional|professional working|limited working|elementary|proficiency|mother tongue|muttersprache|fließend|verhandlungssicher|courant|natif|nativo|fluido|moedertaal|vloeiend|a1|a2|b1|b2|c1|c2)\b/gi,
        '',
      )
      .trim();

    if (!languageName || languageName.length > 36) continue;
    items.push({
      id: makeId('lang'),
      language: languageName,
      proficiency,
      cefrLevel,
      sourceRefs: [makeSourceRef(sourceType, fileName, 'languages', combined, 0.88)],
    });
  }

  return items;
}
