import { downloadBlob } from '@/components/dashboard/formatters';
import type {
  CvQualityAuditResult,
  InterviewPrepResult,
  LinkedInOptimizationResult,
  OutreachKitResult,
  ProfessionalBioResult,
  SkillsGapResult,
} from './types';

const RESERVED_WIN_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
// eslint-disable-next-line no-control-regex -- Intentional sanitization of control & bidi chars in filenames
const UNSAFE_FILENAME_CHARS = /[\u0000-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

function normalizeSlugPart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(UNSAFE_FILENAME_CHARS, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 60)
    .replace(/[-_]+$/g, '');
}

/** Sanitizes a user-derived filename base for safe cross-platform `.md` download. */
export function sanitizeMarkdownFilename(rawBase: string, fallback: string): string {
  const safeFallback = normalizeSlugPart(fallback) || 'career-tool-export';
  const cleaned = normalizeSlugPart(rawBase);
  const base = !cleaned || RESERVED_WIN_NAMES.test(cleaned) ? safeFallback : cleaned;
  return `${base}.md`;
}

/** Escapes HTML angle brackets and strips dangerous URI schemes from Markdown output. */
export function sanitizeMarkdownContent(text: string): string {
  return text
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/(?:javascript|data|vbscript)\s*:/gi, '');
}

/** Downloads a Markdown string as a UTF-8 `.md` file via Blob URL. */
export function downloadMarkdown(markdown: string, filenameBase: string, fallback: string): void {
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, sanitizeMarkdownFilename(filenameBase, fallback));
}

const clean = sanitizeMarkdownContent;

export function buildLinkedInMarkdown(result: LinkedInOptimizationResult, title = 'LinkedIn Optimization'): string {
  const lines = [`# ${clean(title)}`, ''];
  lines.push('## Headlines', ...result.headlines.map((h) => `- **${clean(h.label)}** (${h.charCount}/${h.maxChars}): ${clean(h.text)}`), '');
  lines.push('## About Variations');
  for (const about of result.aboutVariations) {
    lines.push(`### ${clean(about.label)} (${about.charCount}/${about.maxChars})`, clean(about.text), '');
  }
  if (result.featuredSkills.length > 0) {
    lines.push('## Featured Skills', result.featuredSkills.map(clean).join(', '), '');
  }
  return lines.join('\n');
}

export function buildBioMarkdown(result: ProfessionalBioResult, title = 'Professional Bios'): string {
  const lines = [`# ${clean(title)}`, ''];
  if (result.elevatorPitch) lines.push('## Elevator Pitch', clean(result.elevatorPitch), '');
  lines.push('## Short Bio', clean(result.shortBio), '');
  lines.push('## Medium Bio', clean(result.mediumBio), '');
  lines.push('## Speaker / Executive Bio', clean(result.speakerBio), '');
  return lines.join('\n');
}

export function buildSkillsGapMarkdown(result: SkillsGapResult): string {
  const lines = [
    `# Skills Gap Analysis — ${clean(result.targetRole)}`,
    '',
    `- **Weighted Fit:** ${result.weightedScore}%`,
    `- **Overall Coverage:** ${result.coveragePercent}%`,
    '',
  ];
  if (result.verifiedMatches.length > 0) lines.push('## Verified Matches', ...result.verifiedMatches.map((s) => `- ${clean(s)}`), '');
  if (result.partialEvidence.length > 0) lines.push('## Partial Evidence', ...result.partialEvidence.map((s) => `- ${clean(s)}`), '');
  if (result.missingSkills.length > 0) lines.push('## Missing Skills', ...result.missingSkills.map((s) => `- ${clean(s)}`), '');
  if (result.actionPlan.length > 0) lines.push('## Action Plan', ...result.actionPlan.map((step, i) => `${i + 1}. ${clean(step)}`), '');
  return lines.join('\n');
}

export function buildQualityMarkdown(result: CvQualityAuditResult, cvTitle = 'CV Quality Audit'): string {
  const lines = [
    `# ${clean(cvTitle)}`,
    '',
    `- **Score:** ${result.score}/100 (Grade ${clean(result.grade)})`,
    `- **Length:** ${result.wordCount} words (~${result.estimatedPages} pg)`,
    `- **Checks Passed:** ${result.passedChecks}/${result.totalChecks}`,
    '',
  ];
  if (result.strengths.length > 0) lines.push('## Strengths', ...result.strengths.map((s) => `- ${clean(s)}`), '');
  if (result.recommendations.length > 0) lines.push('## Recommendations', ...result.recommendations.map((r) => `- ${clean(r)}`), '');
  if (result.weakVerbFindings.length > 0) {
    lines.push('## Weak Verb Findings', ...result.weakVerbFindings.map((w) => `- **${clean(w.location)}**: "${clean(w.phrase)}" -> ${clean(w.suggestion)}`), '');
  }
  return lines.join('\n');
}

export function buildInterviewMarkdown(result: InterviewPrepResult, targetLabel = 'Interview Prep'): string {
  const lines = [`# ${clean(targetLabel)}`, ''];
  result.questions.forEach((q, idx) => {
    lines.push(`## ${idx + 1}. ${clean(q.question)}`, `*${clean(q.category)} · ${clean(q.difficulty)} · ${clean(q.groundedInRole)}*`, '');
    lines.push(`- **Situation:** ${clean(q.starOutline.situation)}`, `- **Task:** ${clean(q.starOutline.task)}`, `- **Action:** ${clean(q.starOutline.action)}`, `- **Result:** ${clean(q.starOutline.result)}`, '');
  });
  if (result.questionsToAskInterviewer?.length) {
    lines.push('## Questions to Ask', ...result.questionsToAskInterviewer.map((q) => `- ${clean(q)}`), '');
  }
  if (result.gapDefenseTips?.length) {
    lines.push('## Gap Defense Tips', ...result.gapDefenseTips.map((tip) => `- ${clean(tip)}`), '');
  }
  return lines.join('\n');
}

export function buildOutreachMarkdown(result: OutreachKitResult, contextLabel = 'Outreach Draft'): string {
  const lines = [`# ${clean(contextLabel)}`, ''];
  if (result.subjectLine) lines.push(`**Subject:** ${clean(result.subjectLine)}`, '');
  lines.push('## Primary Message', clean(result.primaryMessage.text), '');
  if (result.shortNote.text) lines.push(`## LinkedIn Note (${result.shortNote.charCount}/${result.shortNote.maxChars})`, clean(result.shortNote.text), '');
  if (result.talkingPoints.length > 0) lines.push('## Grounded Talking Points', ...result.talkingPoints.map((p) => `- ${clean(p)}`), '');
  if (result.negotiationLevers?.length) lines.push('## Negotiation Levers', ...result.negotiationLevers.map((l) => `- ${clean(l)}`), '');
  return lines.join('\n');
}
