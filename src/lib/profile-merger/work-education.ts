import type { EducationItem, WorkExperienceItem } from '@/types';
import {
  areCompaniesCompatible,
  areSchoolsCompatible,
  normalizeDateKey,
} from '../profile-match-keys';
import {
  extractYear,
  isPresentString,
  mergeEntriesByMatcher,
  mergeSourceRefs,
  norm,
  orFallback,
  uniqueStrings,
} from './primitives';

function getSeniorityTier(role: string): number | null {
  const tokens = norm(role).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
  for (const t of tokens) {
    if (t === 'intern' || t === 'trainee' || t === 'apprentice') return 0;
    if (t === 'junior' || t === 'jr' || t === 'associate') return 1;
    if (t === 'senior' || t === 'sr') return 2;
    if (t === 'lead' || t === 'staff' || t === 'principal') return 3;
    if (t === 'director' || t === 'head' || t === 'vp' || t === 'chief' || t === 'cto' || t === 'ceo') return 4;
  }
  return null;
}

function hasConflictingSeniority(a: string, b: string): boolean {
  const ta = getSeniorityTier(a);
  const tb = getSeniorityTier(b);
  return ta !== null && tb !== null && ta !== tb;
}

function areRolesCompatible(a: string, b: string): boolean {
  const ra = norm(a).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const rb = norm(b).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!ra || !rb || hasConflictingSeniority(a, b)) return false;
  if (ra === rb) return true;
  const [shorter, longer] = ra.length <= rb.length ? [ra, rb] : [rb, ra];
  return (
    shorter.length >= 4 &&
    (longer.startsWith(`${shorter} `) || longer.endsWith(` ${shorter}`) || longer.includes(` ${shorter} `))
  );
}

function areYearsClearlyDisjoint(cur: WorkExperienceItem, inc: WorkExperienceItem): boolean {
  const curStart = extractYear(cur.startDate);
  const incStart = extractYear(inc.startDate);
  if (!curStart || !incStart) return false;
  const nowYear = new Date().getFullYear();
  const curEnd = cur.isCurrent || isPresentString(cur.endDate) ? nowYear : extractYear(cur.endDate);
  const incEnd = inc.isCurrent || isPresentString(inc.endDate) ? nowYear : extractYear(inc.endDate);
  if (curEnd && curEnd < incStart) return true;
  if (incEnd && incEnd < curStart) return true;
  return (!curEnd || !incEnd) && Math.abs(curStart - incStart) >= 2;
}

function hasExactSameStartYm(a: string, b: string): boolean {
  const ka = normalizeDateKey(a);
  const kb = normalizeDateKey(b);
  return ka.length === 7 && kb.length === 7 && ka === kb;
}

function reconcileEndState(cur: WorkExperienceItem, inc: WorkExperienceItem): { endDate: string; isCurrent: boolean } {
  const curEnd = cur.endDate.trim();
  const incEnd = inc.endDate.trim();
  const curPast = Boolean(curEnd && !isPresentString(curEnd));
  const incPast = Boolean(incEnd && !isPresentString(incEnd));
  if (incPast && (!curPast || cur.isCurrent)) return { endDate: incEnd, isCurrent: false };
  if (curPast) return { endDate: curEnd, isCurrent: false };
  if (cur.isCurrent || inc.isCurrent) {
    const presentLabel = (isPresentString(curEnd) ? curEnd : '') || (isPresentString(incEnd) ? incEnd : '') || 'Present';
    return { endDate: presentLabel, isCurrent: true };
  }
  return { endDate: curEnd || incEnd, isCurrent: false };
}

function reconcileWorkSummary(cur: WorkExperienceItem, inc: WorkExperienceItem): string {
  const curSum = cur.summary.trim();
  const incSum = inc.summary.trim();
  if (!incSum) return cur.summary;
  if (!curSum) return inc.summary;
  const incNorm = norm(incSum);
  const dupInHighlights = cur.highlights.some((h) => {
    const hn = norm(h);
    return hn === incNorm || (incNorm.length >= 20 && hn.includes(incNorm));
  });
  if (curSum.length < 120 && incSum.length >= Math.max(curSum.length * 1.5, curSum.length + 60) && !dupInHighlights) {
    return inc.summary;
  }
  return cur.summary;
}

/** Merges work experience entries, reconciling overlapping roles and employment states. */
export function mergeWorkExperience(
  existing: WorkExperienceItem[],
  incoming: WorkExperienceItem[],
): WorkExperienceItem[] {
  return mergeEntriesByMatcher(existing, incoming, {
    maxItems: 100,
    trackMatchedIndices: true,
    findMatchIndex: (out, inc, matched) =>
      out.findIndex((cur, idx) => {
        if (matched.has(idx)) return false;
        if (!areCompaniesCompatible(cur.company, inc.company)) return false;
        return (
          (areRolesCompatible(cur.role, inc.role) && !areYearsClearlyDisjoint(cur, inc)) ||
          (hasExactSameStartYm(cur.startDate, inc.startDate) && !hasConflictingSeniority(cur.role, inc.role))
        );
      }),
    mergeItem: (cur, inc) => {
      const curType = cur.employmentType?.trim();
      const incType = inc.employmentType?.trim();
      const endState = reconcileEndState(cur, inc);
      return {
        ...cur,
        company: orFallback(cur.company, inc.company),
        role: orFallback(cur.role, inc.role),
        location: orFallback(cur.location, inc.location),
        workMode: cur.workMode || inc.workMode || '',
        employmentType: curType && curType !== 'Full-time' ? curType : incType || curType || 'Full-time',
        startDate: orFallback(cur.startDate, inc.startDate),
        endDate: endState.endDate,
        isCurrent: endState.isCurrent,
        summary: reconcileWorkSummary(cur, inc),
        highlights: uniqueStrings(cur.highlights, inc.highlights),
        technologies: uniqueStrings(cur.technologies, inc.technologies),
        metrics: uniqueStrings(cur.metrics, inc.metrics),
        sourceRefs: mergeSourceRefs(cur.sourceRefs, inc.sourceRefs),
      };
    },
  });
}

function compatibleDegrees(a: string, b: string): boolean {
  const da = norm(a).replace(/\./g, '');
  const db = norm(b).replace(/\./g, '');
  if (!da || !db) return false;
  return da === db || da.includes(db) || db.includes(da);
}

/** Merges education entries matching compatible institutions, degrees, or graduation years. */
export function mergeEducation(existing: EducationItem[], incoming: EducationItem[]): EducationItem[] {
  return mergeEntriesByMatcher(existing, incoming, {
    maxItems: 50,
    trackMatchedIndices: true,
    findMatchIndex: (out, inc, matched) => {
      const incEndYear = extractYear(inc.endDate);
      return out.findIndex((cur, idx) => {
        if (matched.has(idx)) return false;
        if (!areSchoolsCompatible(cur.institution, inc.institution)) return false;
        if (compatibleDegrees(cur.degree, inc.degree)) return true;
        const curEndYear = extractYear(cur.endDate);
        if (incEndYear && curEndYear && incEndYear === curEndYear) return true;
        return !cur.degree.trim() && !inc.degree.trim();
      });
    },
    mergeItem: (cur, inc) => ({
      ...cur,
      institution: orFallback(cur.institution, inc.institution),
      degree: orFallback(cur.degree, inc.degree),
      fieldOfStudy: orFallback(cur.fieldOfStudy, inc.fieldOfStudy),
      location: orFallback(cur.location, inc.location),
      startDate: orFallback(cur.startDate, inc.startDate),
      endDate: orFallback(cur.endDate, inc.endDate),
      gpaOrGrade: orFallback(cur.gpaOrGrade, inc.gpaOrGrade),
      honors: orFallback(cur.honors, inc.honors),
      coursework: uniqueStrings(cur.coursework, inc.coursework),
      sourceRefs: mergeSourceRefs(cur.sourceRefs, inc.sourceRefs),
    }),
  });
}
