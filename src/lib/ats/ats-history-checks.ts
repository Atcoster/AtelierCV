import type { ATSCheckItem, CareerProfile } from '@/types';
import { detectProfileDiagnostics } from '@/lib/parsers/profile-reconstructor';
import { detectDateStyle, parseSortableYearMonth } from './ats-matching';

/** Runs chronology, date consistency, and bullet usage checks (ATS checks 7–9). */
export function buildHistoryAndStructureChecks(profile: CareerProfile): ATSCheckItem[] {
  const checks: ATSCheckItem[] = [];

  // 7. Reverse-chronological date ordering
  const chronologyIssues: string[] = [];
  let prevSortValue: number | null = null;
  for (const exp of profile.workExperience) {
    const sortValue = exp.isCurrent
      ? 999912
      : parseSortableYearMonth(exp.endDate) ?? parseSortableYearMonth(exp.startDate);
    if (sortValue !== null && prevSortValue !== null && sortValue > prevSortValue) {
      chronologyIssues.push(
        `${exp.role || 'Role'} at ${exp.company || 'Company'} (${exp.startDate || exp.endDate})`,
      );
    }
    if (sortValue !== null) {
      prevSortValue = sortValue;
    }
  }
  checks.push({
    id: 'ats-chronology',
    category: 'structure',
    tier: 'ats',
    status: chronologyIssues.length === 0 ? 'pass' : 'warn',
    label: 'Reverse-chronological work ordering',
    detail:
      chronologyIssues.length === 0
        ? 'Work experience entries follow reverse-chronological order (most recent first).'
        : `${chronologyIssues.length} work experience entry appears out of reverse-chronological order.`,
    recommendation:
      chronologyIssues.length > 0
        ? 'Order your Work Experience with your current or most recent role at the top.'
        : undefined,
    issueSamples: chronologyIssues.slice(0, 4),
  });

  // 8. Date consistency (no formatting mix / missing end dates)
  const diagnostics = detectProfileDiagnostics(profile);
  const dateFormatStyles = new Set<string>();
  const dateConsistencySamples: string[] = [];

  for (const exp of profile.workExperience) {
    if (!exp.startDate.trim()) {
      dateConsistencySamples.push(`Missing start date: ${exp.role} at ${exp.company}`);
    }
    if (!exp.isCurrent && !exp.endDate.trim()) {
      dateConsistencySamples.push(`Missing end date: ${exp.role} at ${exp.company}`);
    }
    for (const d of [exp.startDate, exp.endDate]) {
      const style = detectDateStyle(d);
      if (style) dateFormatStyles.add(style);
    }
  }
  for (const edu of profile.education) {
    for (const d of [edu.startDate, edu.endDate]) {
      const style = detectDateStyle(d);
      if (style) dateFormatStyles.add(style);
    }
  }
  const diagnosticDateIssues = diagnostics.filter(
    (d) =>
      d.title.toLowerCase().includes('date') ||
      d.title.toLowerCase().includes('duplicate'),
  );
  if (dateFormatStyles.size > 1) {
    dateConsistencySamples.push(
      `Mixed date formats: ${Array.from(dateFormatStyles).join(', ')}`,
    );
  }
  for (const d of diagnosticDateIssues) {
    if (dateConsistencySamples.length < 4 && !dateConsistencySamples.includes(d.title)) {
      dateConsistencySamples.push(d.title);
    }
  }
  const hasDateConsistencyIssue =
    dateConsistencySamples.length > 0 || dateFormatStyles.size > 1;

  checks.push({
    id: 'ats-date-consistency',
    category: 'completeness',
    tier: 'ats',
    status: hasDateConsistencyIssue ? 'warn' : 'pass',
    label: 'Date format consistency & completeness',
    detail: hasDateConsistencyIssue
      ? dateConsistencySamples.slice(0, 2).join('; ')
      : 'Employment and education dates are complete and consistently formatted.',
    recommendation: hasDateConsistencyIssue
      ? 'Use one uniform date format (e.g. YYYY-MM) and ensure every past role includes an end date.'
      : undefined,
    issueSamples: dateConsistencySamples.slice(0, 4),
  });

  // 9. Bullet usage (highlights.length)
  const totalBullets = profile.workExperience.reduce(
    (acc, w) => acc + w.highlights.filter((h) => h.trim().length > 0).length,
    0,
  );
  const rolesWithoutBullets = profile.workExperience
    .filter((w) => w.highlights.filter((h) => h.trim().length > 0).length === 0)
    .map((w) => `${w.role || 'Role'} at ${w.company || 'Company'}`);

  checks.push({
    id: 'ats-bullet-usage',
    category: 'formatting',
    tier: 'ats',
    status:
      profile.workExperience.length === 0 || totalBullets === 0
        ? 'fail'
        : rolesWithoutBullets.length > 0 || totalBullets < 3
          ? 'warn'
          : 'pass',
    label: 'Structured bullet usage',
    detail:
      totalBullets === 0
        ? 'No bullet highlights found across work experience.'
        : `${totalBullets} experience bullets across ${profile.workExperience.length} role${profile.workExperience.length === 1 ? '' : 's'}.`,
    recommendation:
      totalBullets === 0 || rolesWithoutBullets.length > 0
        ? 'Format each role’s achievements as 2–5 scannable bullet points rather than dense prose.'
        : undefined,
    issueSamples: rolesWithoutBullets.slice(0, 4),
  });

  return checks;
}
