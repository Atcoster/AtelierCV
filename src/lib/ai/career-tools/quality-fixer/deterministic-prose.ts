import type { CareerProfile } from '@/types';
import { COMMON_CV_TYPOS } from '@/lib/ats/content-lexicons';
import { buildPhraseRegex } from '@/lib/ats/content-text-utils';
import type { QualityFixChange } from './types';

type ProseReplacer = string | ((match: string, capture: string) => string);

const FIRST_PERSON_OPENERS: Array<[RegExp, ProseReplacer]> = [
  [/^\s*I\s+am\s+(?:a|an)\s+/i, ''],
  [/^\s*I'm\s+(?:a|an)\s+/i, ''],
  [/^\s*I\s+specialize\s+in\s+/i, 'Specialized in '],
  [/^\s*I\s+enjoy\s+([a-z])/i, (_match: string, ch: string) => `${ch.toUpperCase()}`],
  [/^\s*I\s+thrive\s+in\s+/i, 'Effective in '],
  [/^\s*I\s+have\s+/i, ''],
  [/^\s*I've\s+/i, ''],
  [/^\s*I\s+was\s+responsible\s+for\s+/i, 'Owned '],
  [/^\s*I\s+(?:have\s+)?(led|built|developed|designed|managed|created|delivered|architected|implemented|maintained|engineered)\b/i, (_match: string, v: string) => v[0]!.toUpperCase() + v.slice(1)],
  [/\b(?:As\s+a|In)\s+my\s+role\s+(?:as\s+|at\s+)?/gi, ''],
  [/\bDuring\s+my\s+work\s+at\s+/gi, 'At '],
  [/\bmy\s+work\s+/gi, ''],
  [/\b(?:I\s+enjoy|I\s+specialize\s+in|I\s+thrive\s+in)\b/gi, 'Focused on'],
  [/\b(?:I\s+was|I\s+am|I'm|I've|I'd|I|me|myself)\b\s*/g, ''],
  [/\b[Mm]y\b\s+/g, ''],
];

const WEAK_REWRITES: Array<[RegExp, string[]]> = [
  [/\bworked\s+extensively\s+with\b/i, ['Engineered solutions with', 'Built production features using', 'Delivered systems with']],
  [/\bresponsible\s+for\b/i, ['Owned', 'Led', 'Directed', 'Spearheaded']],
  [/\bworked\s+on\b/i, ['Built', 'Engineered', 'Delivered', 'Implemented']],
  [/\bhelped\s+with\b/i, ['Partnered to deliver', 'Accelerated', 'Co-built']],
  [/\bassisted\s+(?:in|with)\b/i, ['Supported', 'Co-delivered', 'Executed']],
  [/\bduties\s+included\b/i, ['Executed', 'Delivered', 'Managed']],
  [/\btasked\s+with\b/i, ['Chartered to', 'Spearheaded', 'Led']],
  [/\bparticipated\s+in\b/i, ['Contributed to', 'Collaborated on']],
];

const CLICHE_REMOVAL_TERMS = [
  'passionate about', 'passionate', 'dynamic', 'hardworking', 'hard-working',
  'team player', 'go-getter', 'synergy', 'detail-oriented', 'detail oriented',
  'self-starter', 'self starter', 'thought leader', 'results-driven', 'results driven',
  'proven track record of', 'proven track record', 'rockstar', 'ninja',
  'think outside the box', 'wear many hats', 'value-add',
];

const REPETITION_ALTERNATIVES: Record<string, string[]> = {
  application: ['platform', 'product', 'software system', 'solution'],
  applications: ['platforms', 'products', 'software systems', 'solutions'],
  developed: ['engineered', 'built', 'delivered', 'implemented'],
  user: ['customer', 'client', 'end-user'],
  users: ['customers', 'clients', 'end-users'],
  performance: ['speed', 'responsiveness', 'throughput'],
  experience: ['background', 'expertise', 'track record'],
  including: ['such as', 'spanning', 'covering'],
  various: ['multiple', 'diverse', 'key'],
  front: ['UI', 'client-side', 'interface'],
};

function cleanSentence(text: string): string {
  const cleaned = text.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/^[,;:\s-]+/, '').trim();
  return cleaned ? cleaned[0]!.toUpperCase() + cleaned.slice(1) : '';
}

function mapAllProse(profile: CareerProfile, transform: (text: string, idx: number) => string): CareerProfile {
  let idx = 0;
  return {
    ...profile,
    summary: transform(profile.summary, idx++),
    workExperience: profile.workExperience.map((exp) => ({
      ...exp,
      summary: transform(exp.summary, idx++),
      highlights: exp.highlights.map((h) => transform(h, idx++)),
    })),
  };
}

export function fixFirstPersonVoice(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  let edits = 0;
  const next = mapAllProse(profile, (text) => {
    if (!text.trim()) return text;
    let out = text;
    for (const [re, rep] of FIRST_PERSON_OPENERS) {
      out = typeof rep === 'function' ? out.replace(re, rep) : out.replace(re, rep);
    }
    out = cleanSentence(out);
    if (out !== text.trim()) edits += 1;
    return out;
  });
  if (edits === 0) return profile;
  changes.push({ checkId: 'content-first-person-pronouns', label: 'Implied first-person CV voice', before: `${edits} first-person phrasing item(s)`, after: 'Converted to direct active CV voice' });
  return next;
}

export function fixWeakVerbs(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  let edits = 0;
  const next = mapAllProse(profile, (text, i) => {
    let out = text;
    for (const [re, choices] of WEAK_REWRITES) {
      if (re.test(out)) {
        out = out.replace(re, choices[i % choices.length]!);
      }
    }
    out = cleanSentence(out);
    if (out !== text.trim()) edits += 1;
    return out;
  });
  if (edits === 0) return profile;
  changes.push({ checkId: 'content-weak-verbs', label: 'Active phrasing (strong action verbs)', before: `${edits} passive/weak phrase item(s)`, after: 'Replaced with active ownership verbs' });
  return next;
}

export function fixCliches(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  let edits = 0;
  const next = mapAllProse(profile, (text) => {
    let out = text;
    for (const term of CLICHE_REMOVAL_TERMS) {
      out = out.replace(buildPhraseRegex(term), ' ');
    }
    out = cleanSentence(
      out
        .replace(/^\s*(?:and|or|with|of)\s+/i, '')
        .replace(/\b(?:with|and|of)\s+(?=,|\.|$)/gi, '')
        .replace(/\b(?:and|or)\s+(?:and|or)\b/gi, 'and'),
    );
    if (out !== text.trim()) edits += 1;
    return out;
  });
  if (edits === 0) return profile;
  changes.push({ checkId: 'content-cliches', label: 'Cliché & buzzword discipline', before: `${edits} generic cliché item(s)`, after: 'Stripped generic buzzwords cleanly' });
  return next;
}

export function fixRepetition(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  const seenCounts = new Map<string, number>();
  let swapped = 0;
  const skillNames = new Set(profile.skills.map((s) => s.name.trim().toLowerCase()));
  const next = mapAllProse(profile, (text) => {
    let out = text;
    for (const [word, alts] of Object.entries(REPETITION_ALTERNATIVES)) {
      if (skillNames.has(word)) continue;
      const re = new RegExp(`\\b${word}\\b`, 'gi');
      out = out.replace(re, (match) => {
        const count = (seenCounts.get(word) ?? 0) + 1;
        seenCounts.set(word, count);
        if (count <= 2) return match;
        swapped += 1;
        const alt = alts[(count - 3) % alts.length]!;
        return match[0] === match[0]!.toUpperCase() ? alt[0]!.toUpperCase() + alt.slice(1) : alt;
      });
    }
    return out;
  });
  if (swapped === 0) return profile;
  changes.push({ checkId: 'content-repetition', label: 'Word repetition check', before: `${swapped} overused repetition(s)`, after: `Varied phrasing across ${swapped} repeated occurrences` });
  return next;
}

export function fixSpellingAndBrevity(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  let edits = 0;
  const next = mapAllProse(profile, (text) => {
    let out = text.replace(/\bdid\s+used\b/gi, 'used').replace(/\bin\s+order\s+to\b/gi, 'to').replace(/\bwith\s+a\s+strong\s+focus\s+on\b/gi, 'focused on').replace(/\bvarious\s+different\b/gi, 'multiple');
    for (const typo of COMMON_CV_TYPOS) {
      out = out.replace(new RegExp(typo.pattern.source, 'gi'), typo.correct);
    }
    out = cleanSentence(out);
    if (out !== text.trim()) edits += 1;
    return out;
  });
  if (edits === 0) return profile;
  changes.push({ checkId: 'content-spelling', label: 'Spelling & concise phrasing', before: `${edits} verbose/typo segment(s)`, after: 'Cleaned typos and tightened filler wording' });
  return next;
}

export function fixSummaryAndHeadline(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  let next = profile;
  if (next.headline.trim().length < 6 && next.workExperience[0]?.role) {
    const topSkills = next.skills.slice(0, 3).map((s) => s.name).filter(Boolean).join(' · ');
    const headline = topSkills ? `${next.workExperience[0].role} · ${topSkills}` : next.workExperience[0].role;
    changes.push({ checkId: 'ats-headline', label: 'Target role headline', before: next.headline || 'Empty', after: headline });
    next = { ...next, headline };
  }
  if (next.summary.trim().split(/\s+/).filter(Boolean).length < 15 && next.workExperience.length > 0) {
    const topSkills = next.skills.slice(0, 4).map((s) => s.name).filter(Boolean).join(', ');
    const role = next.workExperience[0]?.role || 'Specialist';
    const summary = topSkills
      ? `${role} focused on delivering measurable product outcomes with ${topSkills} across collaborative engineering teams.`
      : `${role} with verified delivery across production projects and cross-functional teams.`;
    changes.push({ checkId: 'ats-summary-length', label: 'Professional summary positioning', before: next.summary || 'Short/empty', after: summary });
    next = { ...next, summary };
  }
  return next;
}
