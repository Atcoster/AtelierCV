import type { ATSCheckItem, CareerProfile } from '@/types';
import { CLICHE_PHRASES, STOP_WORDS, WEAK_PHRASE_RULES } from './content-lexicons';
import { buildPhraseRegex } from './content-text-utils';

export interface StyleCheckResult {
  checks: ATSCheckItem[];
  clichesFound: string[];
  repeatedWords: Array<{ word: string; count: number }>;
  weakVerbsFound: string[];
  weakVerbFindings: Array<{ location: string; phrase: string; suggestion: string }>;
}

function evaluateClicheCheck(profile: CareerProfile): {
  check: ATSCheckItem;
  clichesFound: string[];
} {
  const searchTargets = [
    profile.headline,
    profile.summary,
    ...profile.workExperience.flatMap((w) => [w.summary, ...w.highlights]),
    ...profile.projects.flatMap((p) => [p.summary, ...p.highlights]),
    ...(profile.strengths ?? []).flatMap((s) => [s.title, s.description]),
  ].filter(Boolean);

  const clichesFoundSet = new Set<string>();
  const clicheSamples: string[] = [];
  for (const phrase of CLICHE_PHRASES) {
    const regex = buildPhraseRegex(phrase);
    for (const block of searchTargets) {
      if (regex.test(block)) {
        clichesFoundSet.add(phrase);
        if (clicheSamples.length < 5) clicheSamples.push(`"${phrase}"`);
        break;
      }
    }
  }
  const clichesFound = Array.from(clichesFoundSet);

  return {
    clichesFound,
    check: {
      id: 'content-cliches',
      category: 'style',
      tier: 'content',
      status: clichesFound.length === 0 ? 'pass' : clichesFound.length <= 2 ? 'warn' : 'fail',
      label: 'Cliché & buzzword discipline',
      detail:
        clichesFound.length === 0
          ? 'No generic CV clichés or hollow buzzwords detected.'
          : `Detected ${clichesFound.length} generic cliché${clichesFound.length > 1 ? 's' : ''}: ${clichesFound.slice(0, 5).join(', ')}.`,
      recommendation:
        clichesFound.length > 0
          ? 'Replace generic self-labels with verifiable projects, tools, and measurable outcomes.'
          : undefined,
      issueSamples: clicheSamples,
    },
  };
}

function evaluateRepetitionCheck(profile: CareerProfile): {
  check: ATSCheckItem;
  repeatedWords: Array<{ word: string; count: number }>;
} {
  const repetitionText = [
    profile.summary,
    ...profile.workExperience.flatMap((w) => [w.summary, ...w.highlights]),
  ].join(' ');
  const wordCounts = new Map<string, number>();
  const tokens = repetitionText.toLowerCase().match(/[a-z\u00C0-\u024F]{4,}/g) ?? [];
  for (const token of tokens) {
    if (STOP_WORDS.has(token)) continue;
    wordCounts.set(token, (wordCounts.get(token) ?? 0) + 1);
  }
  const repeatedWords = Array.from(wordCounts.entries())
    .filter(([, count]) => count >= 4)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  return {
    repeatedWords,
    check: {
      id: 'content-repetition',
      category: 'brevity',
      tier: 'content',
      status: repeatedWords.length === 0 ? 'pass' : repeatedWords.length <= 3 ? 'warn' : 'fail',
      label: 'Word repetition check',
      detail:
        repeatedWords.length === 0
          ? 'Vocabulary varies cleanly across your summary and experience bullets.'
          : `${repeatedWords.length} word${repeatedWords.length > 1 ? 's' : ''} repeated 4+ times across summary and work bullets.`,
      recommendation:
        repeatedWords.length > 0
          ? `Vary phrasing for overused terms (${repeatedWords
              .slice(0, 4)
              .map((r) => `${r.word} ×${r.count}`)
              .join(', ')}).`
          : undefined,
      issueSamples: repeatedWords.map((r) => `${r.word} (×${r.count})`),
    },
  };
}

function evaluateWeakVerbCheck(profile: CareerProfile): {
  check: ATSCheckItem;
  weakVerbsFound: string[];
  weakVerbFindings: Array<{ location: string; phrase: string; suggestion: string }>;
} {
  const weakVerbsFoundSet = new Set<string>();
  const weakVerbFindings: Array<{ location: string; phrase: string; suggestion: string }> = [];
  const weakSamples: string[] = [];

  const scanSegments = [
    ...(profile.summary.trim()
      ? [{ location: 'Professional Summary', samplePrefix: 'Summary: ', text: profile.summary }]
      : []),
    ...profile.workExperience.flatMap((exp) => {
      const loc = `${exp.role || 'Role'} at ${exp.company || 'Company'}`;
      return [exp.summary, ...exp.highlights]
        .filter(Boolean)
        .map((text) => ({ location: loc, samplePrefix: '', text }));
    }),
  ];

  for (const seg of scanSegments) {
    for (const rule of WEAK_PHRASE_RULES) {
      if (buildPhraseRegex(rule.phrase).test(seg.text)) {
        weakVerbsFoundSet.add(rule.phrase);
        weakVerbFindings.push({
          location: seg.location,
          phrase: rule.phrase,
          suggestion: rule.suggestion,
        });
        if (weakSamples.length < 5) {
          weakSamples.push(
            seg.samplePrefix
              ? `${seg.samplePrefix}"${rule.phrase}"`
              : `"${rule.phrase}" in ${seg.location}`,
          );
        }
      }
    }
  }

  const weakVerbsFound = Array.from(weakVerbsFoundSet);
  return {
    weakVerbsFound,
    weakVerbFindings,
    check: {
      id: 'content-weak-verbs',
      category: 'impact',
      tier: 'content',
      status: weakVerbsFound.length === 0 ? 'pass' : weakVerbsFound.length <= 2 ? 'warn' : 'fail',
      label: 'Active phrasing (no passive duties)',
      detail:
        weakVerbsFound.length === 0
          ? 'No passive filler phrases like "responsible for" or "worked on" found.'
          : `Found ${weakVerbsFound.length} weak/passive phrase${weakVerbsFound.length > 1 ? 's' : ''}: ${weakVerbsFound.join(', ')}.`,
      recommendation:
        weakVerbsFound.length > 0
          ? 'Replace passive duty phrases with ownership verbs such as Led, Architected, Delivered, or Reduced.'
          : undefined,
      issueSamples: weakSamples,
    },
  };
}

/** Runs cliché, repetition, and weak-verb content checks (checks 1–3). */
export function runStyleChecks(profile: CareerProfile): StyleCheckResult {
  const cliche = evaluateClicheCheck(profile);
  const repetition = evaluateRepetitionCheck(profile);
  const weak = evaluateWeakVerbCheck(profile);
  return {
    checks: [cliche.check, repetition.check, weak.check],
    clichesFound: cliche.clichesFound,
    repeatedWords: repetition.repeatedWords,
    weakVerbsFound: weak.weakVerbsFound,
    weakVerbFindings: weak.weakVerbFindings,
  };
}
