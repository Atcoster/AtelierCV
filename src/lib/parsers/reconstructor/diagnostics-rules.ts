import type {
  CareerProfile,
  EducationItem,
  ProfileDiagnostic,
  SkillItem,
} from '@/types';
import { makeId } from './helpers';
import { PRESENT_ONLY_REGEX } from './patterns';

export const WEAK_VERB_PATTERNS: Array<{ regex: RegExp; phrase: string; replacement: string }> = [
  { regex: /\bworked on\b/i, phrase: 'worked on', replacement: 'engineered, delivered, or led' },
  { regex: /\bhelped with\b/i, phrase: 'helped with', replacement: 'collaborated to deliver or accelerated' },
  { regex: /\bresponsible for\b/i, phrase: 'responsible for', replacement: 'owned, directed, or architected' },
  { regex: /\bassisted with\b/i, phrase: 'assisted with', replacement: 'supported, co-delivered, or streamlined' },
  { regex: /\bduties included\b/i, phrase: 'duties included', replacement: 'direct action verbs describing outcomes' },
  { regex: /\btasked with\b/i, phrase: 'tasked with', replacement: 'spearheaded or executed' },
  { regex: /\bparticipated in\b/i, phrase: 'participated in', replacement: 'contributed to or drove' },
  { regex: /\bhandled\b/i, phrase: 'handled', replacement: 'managed, resolved, or automated' },
];

export const COMMON_SPELLING_ISSUES: Array<{ wrong: RegExp; correct: string }> = [
  { wrong: /\bteh\b/i, correct: 'the' },
  { wrong: /\brecieve\b/i, correct: 'receive' },
  { wrong: /\bmanagment\b/i, correct: 'management' },
  { wrong: /\bexperiance\b/i, correct: 'experience' },
  { wrong: /\bdevelopement\b/i, correct: 'development' },
  { wrong: /\bresponsibile\b/i, correct: 'responsible' },
  { wrong: /\bachivement\b/i, correct: 'achievement' },
  { wrong: /\bseperate\b/i, correct: 'separate' },
  { wrong: /\boccured\b/i, correct: 'occurred' },
  { wrong: /\buntill\b/i, correct: 'until' },
  { wrong: /\benviroment\b/i, correct: 'environment' },
  { wrong: /\bperformace\b/i, correct: 'performance' },
];

export function detectDateFormatStyle(dateValue: string): string | null {
  const trimmed = dateValue.trim();
  if (!trimmed || PRESENT_ONLY_REGEX.test(trimmed)) return null;
  if (/^\d{4}-\d{2}$/.test(trimmed)) return 'YYYY-MM';
  if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(trimmed)) return 'DD.MM.YYYY';
  if (/^\d{1,2}\.\d{4}$/.test(trimmed)) return 'MM.YYYY';
  if (/^\d{1,2}\/\d{4}$/.test(trimmed)) return 'MM/YYYY';
  if (/^[\p{L}]+\s+\d{4}$/u.test(trimmed)) return 'Month YYYY';
  if (/^\d{4}$/.test(trimmed)) return 'YYYY';
  return 'other';
}

export function collectCompletenessDiagnostics(
  profile: CareerProfile,
  diagnostics: ProfileDiagnostic[],
): void {
  if (!profile.personalDetails.fullName.trim()) {
    diagnostics.push({
      id: makeId('diag'),
      severity: 'error',
      category: 'completeness',
      section: 'personalDetails',
      field: 'fullName',
      title: 'Missing full name',
      message: 'Add your full name so employers and ATS parsers can identify your profile.',
      suggestion: 'Enter your name in Personal Details.',
    });
  }
  if (!profile.personalDetails.email.trim()) {
    diagnostics.push({
      id: makeId('diag'),
      severity: 'warning',
      category: 'ats',
      section: 'personalDetails',
      field: 'email',
      title: 'Missing contact email',
      message:
        'No email address was detected. Most application portals require an email in your CV header.',
      suggestion: 'Add a professional email address.',
    });
  }
  if (!profile.summary.trim() || profile.summary.trim().length < 40) {
    diagnostics.push({
      id: makeId('diag'),
      severity: 'warning',
      category: 'completeness',
      section: 'summary',
      title: 'Professional summary is missing or too brief',
      message:
        'A concise 2–4 sentence summary anchors your positioning for both recruiters and ATS keyword ranking.',
      suggestion: 'Summarize your core specialization, years of experience, and measurable impact.',
    });
  }
}

export function collectEducationDiagnostics(
  education: EducationItem[],
  dateFormatsSeen: Set<string>,
  diagnostics: ProfileDiagnostic[],
): void {
  for (const edu of education) {
    if (!edu.endDate.trim() && !edu.startDate.trim()) {
      diagnostics.push({
        id: makeId('diag'),
        severity: 'info',
        category: 'completeness',
        section: 'education',
        field: edu.id,
        title: `Missing dates for ${edu.institution || 'education'}`,
        message: `"${edu.degree || 'Program'}" at "${edu.institution}" has no graduation or attendance dates.`,
        suggestion: 'Add attendance or graduation years if relevant.',
      });
    }
    for (const d of [edu.startDate, edu.endDate]) {
      const style = detectDateFormatStyle(d);
      if (style) dateFormatsSeen.add(style);
    }
  }
}

export function collectSkillDiagnostics(
  skills: SkillItem[],
  diagnostics: ProfileDiagnostic[],
): void {
  const skillCounts = new Map<string, number>();
  for (const sk of skills) {
    const key = sk.name.trim().toLowerCase();
    if (!key) continue;
    skillCounts.set(key, (skillCounts.get(key) ?? 0) + 1);
  }
  const duplicateSkills = Array.from(skillCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([name]) => name);
  if (duplicateSkills.length > 0) {
    diagnostics.push({
      id: makeId('diag'),
      severity: 'warning',
      category: 'formatting',
      section: 'skills',
      title: 'Duplicate skills detected',
      message: `Repeated skills found: ${duplicateSkills.join(', ')}.`,
      suggestion: 'Remove duplicate skill entries to keep your skills grid clean.',
    });
  }
}

export function collectSummaryFormattingDiagnostics(
  summary: string,
  diagnostics: ProfileDiagnostic[],
): void {
  for (const typo of COMMON_SPELLING_ISSUES) {
    if (typo.wrong.test(summary)) {
      diagnostics.push({
        id: makeId('diag'),
        severity: 'warning',
        category: 'formatting',
        section: 'summary',
        title: 'Possible spelling typo in summary',
        message: `Detected a likely typo that should be corrected to "${typo.correct}".`,
        suggestion: `Replace with "${typo.correct}".`,
      });
    }
  }

  if (/\s{2,}/.test(summary)) {
    diagnostics.push({
      id: makeId('diag'),
      severity: 'info',
      category: 'formatting',
      section: 'summary',
      title: 'Extra whitespace in summary',
      message: 'Double spaces were found in your summary text.',
      suggestion: 'Normalize spacing for clean print typography.',
    });
  }
}
