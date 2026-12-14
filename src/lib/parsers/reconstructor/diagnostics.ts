import type { CareerProfile, ProfileDiagnostic } from '@/types';
import { collectExperienceDiagnostics } from './diagnostics-experience';
import {
  collectCompletenessDiagnostics,
  collectEducationDiagnostics,
  collectSkillDiagnostics,
  collectSummaryFormattingDiagnostics,
} from './diagnostics-rules';
import { makeId } from './helpers';

export function detectProfileDiagnostics(profile: CareerProfile): ProfileDiagnostic[] {
  const diagnostics: ProfileDiagnostic[] = [];

  collectCompletenessDiagnostics(profile, diagnostics);

  const dateFormatsSeen = new Set<string>();
  const rolesWithoutMetrics = collectExperienceDiagnostics(
    profile.workExperience,
    dateFormatsSeen,
    diagnostics,
  );

  collectEducationDiagnostics(profile.education, dateFormatsSeen, diagnostics);

  if (dateFormatsSeen.size > 1) {
    diagnostics.push({
      id: makeId('diag'),
      severity: 'warning',
      category: 'formatting',
      section: 'workExperience',
      title: 'Inconsistent date formats',
      message: `Mixed date formats detected (${Array.from(dateFormatsSeen).join(', ')}).`,
      suggestion: 'Standardize all dates to one format (such as YYYY-MM or Mon YYYY).',
    });
  }

  if (rolesWithoutMetrics > 0) {
    diagnostics.push({
      id: makeId('diag'),
      severity: 'info',
      category: 'impact',
      section: 'workExperience',
      title: 'Missing quantifiable achievements',
      message: `${rolesWithoutMetrics} role${rolesWithoutMetrics > 1 ? 's lack' : ' lacks'} measurable numbers, percentages, scale, or time-saved metrics.`,
      suggestion:
        'Where accurate, quantify outcomes (e.g., team size, latency reduction, revenue impact, or adoption).',
    });
  }

  collectSkillDiagnostics(profile.skills, diagnostics);
  collectSummaryFormattingDiagnostics(profile.summary, diagnostics);

  return diagnostics;
}
