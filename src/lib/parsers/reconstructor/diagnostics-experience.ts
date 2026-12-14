import type { ProfileDiagnostic, WorkExperienceItem } from '@/types';
import { makeId } from './helpers';
import {
  COMMON_SPELLING_ISSUES,
  detectDateFormatStyle,
  WEAK_VERB_PATTERNS,
} from './diagnostics-rules';

export function collectExperienceDiagnostics(
  workExperience: WorkExperienceItem[],
  dateFormatsSeen: Set<string>,
  diagnostics: ProfileDiagnostic[],
): number {
  const seenRoles = new Set<string>();
  let rolesWithoutMetrics = 0;

  for (const exp of workExperience) {
    if (!exp.startDate.trim()) {
      diagnostics.push({
        id: makeId('diag'),
        severity: 'warning',
        category: 'completeness',
        section: 'workExperience',
        field: exp.id,
        title: `Missing start date at ${exp.company || 'role'}`,
        message: `"${exp.role || 'Untitled role'}" at "${exp.company || 'Unknown company'}" is missing a start date.`,
        suggestion: 'Add a start date (for example, 2022-04 or Apr 2022) to avoid timeline gaps.',
      });
    }
    if (!exp.isCurrent && !exp.endDate.trim()) {
      diagnostics.push({
        id: makeId('diag'),
        severity: 'warning',
        category: 'completeness',
        section: 'workExperience',
        field: exp.id,
        title: `Missing end date at ${exp.company || 'role'}`,
        message: `"${exp.role}" at "${exp.company}" has no end date and is not marked as current.`,
        suggestion: 'Specify an end date or toggle "Current role".',
      });
    }

    for (const d of [exp.startDate, exp.endDate]) {
      const style = detectDateFormatStyle(d);
      if (style) dateFormatsSeen.add(style);
    }

    // Duplicate work experience check
    const roleKey = `${exp.company.trim().toLowerCase()}::${exp.role.trim().toLowerCase()}::${exp.startDate.trim().toLowerCase()}`;
    if (exp.company.trim() && exp.role.trim()) {
      if (seenRoles.has(roleKey)) {
        diagnostics.push({
          id: makeId('diag'),
          severity: 'warning',
          category: 'formatting',
          section: 'workExperience',
          field: exp.id,
          title: 'Possible duplicate experience entry',
          message: `"${exp.role}" at "${exp.company}" appears more than once.`,
          suggestion: 'Merge or remove the duplicate role entry.',
        });
      }
      seenRoles.add(roleKey);
    }

    // Weak action verbs & unclear responsibilities
    const allRoleText = [exp.summary, ...exp.highlights].join(' ');
    if (allRoleText.trim().length < 25) {
      diagnostics.push({
        id: makeId('diag'),
        severity: 'warning',
        category: 'impact',
        section: 'workExperience',
        field: exp.id,
        title: `Unclear responsibilities for ${exp.role || exp.company}`,
        message: 'This role has fewer than 25 characters of description or achievement bullets.',
        suggestion: 'Add 2–4 specific bullet points describing what you built, improved, or led.',
      });
    }

    for (const bullet of exp.highlights) {
      for (const weak of WEAK_VERB_PATTERNS) {
        if (weak.regex.test(bullet)) {
          diagnostics.push({
            id: makeId('diag'),
            severity: 'info',
            category: 'impact',
            section: 'workExperience',
            field: exp.id,
            title: `Weak phrasing detected ("${weak.phrase}")`,
            message: `Bullet "${bullet.slice(0, 80)}${bullet.length > 80 ? '...' : ''}" uses passive phrasing.`,
            suggestion: `Replace "${weak.phrase}" with stronger action verbs such as: ${weak.replacement}.`,
          });
          break;
        }
      }

      if (/^[a-z]/.test(bullet.trim())) {
        diagnostics.push({
          id: makeId('diag'),
          severity: 'info',
          category: 'formatting',
          section: 'workExperience',
          field: exp.id,
          title: 'Lowercase bullet start',
          message: `Bullet starts with a lowercase letter: "${bullet.slice(0, 60)}".`,
          suggestion: 'Capitalize the first word of each bullet consistently.',
        });
      }
    }

    // Quantifiable achievements check
    const hasMetrics =
      exp.metrics.length > 0 ||
      /\b\d+(?:\.\d+)?%|\$[\d,]+|\b\d{2,}\+?\b|\b\d+[xX]\b/.test(allRoleText);
    if (!hasMetrics && allRoleText.trim().length >= 25) {
      rolesWithoutMetrics += 1;
    }

    // Spelling/grammar spot check
    for (const typo of COMMON_SPELLING_ISSUES) {
      if (typo.wrong.test(allRoleText)) {
        diagnostics.push({
          id: makeId('diag'),
          severity: 'warning',
          category: 'formatting',
          section: 'workExperience',
          field: exp.id,
          title: `Possible spelling typo in ${exp.company || 'experience'}`,
          message: `Detected a likely typo that should be corrected to "${typo.correct}".`,
          suggestion: `Review and replace with "${typo.correct}".`,
        });
      }
    }
  }

  return rolesWithoutMetrics;
}
