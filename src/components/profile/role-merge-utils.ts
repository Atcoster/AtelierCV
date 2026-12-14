import { parseCvYearMonth } from '@/lib/i18n/date-parse';
import type { CareerProfile, WorkExperienceItem } from '@/types';

export interface SameCompanyMergeCandidate {
  primaryExpId: string;
  secondaryExpId: string;
  company: string;
  primaryRole: string;
  secondaryRole: string;
  mergedRange: string;
}

const PRESENT_RE = /^(?:present|current|now|actualidad|heden|heute|présent)$/i;

function toSortableYm(dateStr: string, isCurrent?: boolean): number | null {
  const trimmed = dateStr.trim();
  if (isCurrent || PRESENT_RE.test(trimmed)) return 999912;
  const parsed = parseCvYearMonth(trimmed);
  if (parsed) return parsed.year * 100 + parsed.month;
  if (/^\d{4}$/.test(trimmed)) return Number(trimmed) * 100 + 1;
  return null;
}

function dedupeStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function computeSpan(a: WorkExperienceItem, b: WorkExperienceItem): { startDate: string; endDate: string; isCurrent: boolean } {
  const sA = toSortableYm(a.startDate);
  const sB = toSortableYm(b.startDate);
  const startDate = sA !== null && sB !== null ? (sA <= sB ? a.startDate : b.startDate) : a.startDate.trim() || b.startDate.trim();
  const isCurrent = Boolean(a.isCurrent || b.isCurrent);
  if (isCurrent) return { startDate, endDate: 'Present', isCurrent: true };
  const eA = toSortableYm(a.endDate);
  const eB = toSortableYm(b.endDate);
  const endDate = eA !== null && eB !== null ? (eA >= eB ? a.endDate : b.endDate) : a.endDate.trim() || b.endDate.trim();
  return { startDate, endDate, isCurrent: false };
}

/** Detects distinct roles at the same company so the Smart Coach can offer a 1-click continuous merge. */
export function detectSameCompanyMergeCandidates(roles: WorkExperienceItem[]): SameCompanyMergeCandidate[] {
  const groups = new Map<string, WorkExperienceItem[]>();
  for (const exp of roles) {
    const companyKey = exp.company.trim().toLowerCase();
    if (!companyKey || companyKey === 'organization (confirm)') continue;
    const list = groups.get(companyKey) ?? [];
    list.push(exp);
    groups.set(companyKey, list);
  }
  const results: SameCompanyMergeCandidate[] = [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const scored = [...group].sort((a, b) => {
      const lenDiff = [b.summary, ...b.highlights].join(' ').trim().length - [a.summary, ...a.highlights].join(' ').trim().length;
      if (lenDiff !== 0) return lenDiff;
      return (toSortableYm(b.endDate, b.isCurrent) ?? 0) - (toSortableYm(a.endDate, a.isCurrent) ?? 0);
    });
    const primary = scored[0]!;
    const secondary = scored.find((r) => r.id !== primary.id && !(r.role.trim().toLowerCase() === primary.role.trim().toLowerCase() && r.startDate.trim().toLowerCase() === primary.startDate.trim().toLowerCase()));
    if (!secondary) continue;
    const span = computeSpan(primary, secondary);
    const mergedRange = [span.startDate, span.endDate].filter(Boolean).join(' – ');
    results.push({ primaryExpId: primary.id, secondaryExpId: secondary.id, company: primary.company.trim(), primaryRole: primary.role.trim(), secondaryRole: secondary.role.trim(), mergedRange });
  }
  return results;
}

/** Merges a suspicious dateless fragment role into the immediately preceding role entry. */
export function mergeExperienceIntoPrevious(profile: CareerProfile, expId: string): CareerProfile {
  const idx = profile.workExperience.findIndex((item) => item.id === expId);
  if (idx <= 0) return profile;
  const [prev, broken] = [profile.workExperience[idx - 1], profile.workExperience[idx]];
  if (!broken || !prev) return profile;
  const prose = [broken.role, broken.company, broken.summary].map((s) => s.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  const mergedSummary = [prev.summary.trim(), prose].filter(Boolean).join(' ');
  const mergedHighlights = dedupeStrings([...prev.highlights, ...broken.highlights]);
  const mergedTech = dedupeStrings([...prev.technologies, ...broken.technologies]);
  return { ...profile, workExperience: profile.workExperience.filter((item) => item.id !== expId).map((item) => (item.id === prev.id ? { ...item, summary: mergedSummary, highlights: mergedHighlights, technologies: mergedTech } : item)) };
}

/** Combines two same-company roles into one continuous role spanning the full date range and preserving all details. */
export function mergeSameCompanyRoles(profile: CareerProfile, primaryExpId: string, secondaryExpId: string): CareerProfile {
  const primary = profile.workExperience.find((e) => e.id === primaryExpId);
  const secondary = profile.workExperience.find((e) => e.id === secondaryExpId);
  if (!primary || !secondary || primary.id === secondary.id) return profile;
  const span = computeSpan(primary, secondary);
  const merged: WorkExperienceItem = {
    ...primary,
    location: primary.location.trim() || secondary.location.trim(),
    workMode: primary.workMode || secondary.workMode || '',
    employmentType: primary.employmentType.trim() || secondary.employmentType.trim() || 'Full-time',
    startDate: span.startDate,
    endDate: span.endDate,
    isCurrent: span.isCurrent,
    summary: dedupeStrings([primary.summary, secondary.summary]).join(' '),
    highlights: dedupeStrings([...primary.highlights, ...secondary.highlights]),
    technologies: dedupeStrings([...primary.technologies, ...secondary.technologies]),
    metrics: dedupeStrings([...primary.metrics, ...secondary.metrics]),
    sourceRefs: [...primary.sourceRefs, ...secondary.sourceRefs],
  };
  return {
    ...profile,
    workExperience: profile.workExperience.filter((e) => e.id !== secondaryExpId).map((e) => (e.id === primaryExpId ? merged : e)),
  };
}
