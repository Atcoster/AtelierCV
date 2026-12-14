import type { CareerProfile, CVDesignConfig } from '@/types';
import {
  parseSortableYearMonth,
  PRESENT_DATE_ALIASES,
} from '@/lib/ats/ats-matching';
import type { QualityFixChange } from './types';

function formatYearMonth(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (PRESENT_DATE_ALIASES.has(trimmed.toLowerCase())) return trimmed;
  if (/^\d{4}-\d{2}$/.test(trimmed)) return trimmed;
  const isoDay = /^(\d{4})-(\d{1,2})-\d{1,2}$/.exec(trimmed);
  if (isoDay) return `${isoDay[1]}-${String(Math.min(12, Math.max(1, Number(isoDay[2])))).padStart(2, '0')}`;
  const numeric = parseSortableYearMonth(trimmed);
  if (!numeric || numeric === 999912) return trimmed;
  const year = Math.floor(numeric / 100);
  const month = Math.min(12, Math.max(1, numeric % 100));
  return `${year}-${String(month).padStart(2, '0')}`;
}

function splitProseIntoBullets(summary: string): string[] {
  const cleaned = summary.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const rawParts = cleaned
    .split(/(?<=[.!?])\s+|;\s+/)
    .map((part) => part.replace(/^[-•*\d.)\s]+/, '').trim())
    .filter((part) => part.length >= 12);
  if (rawParts.length >= 2) return rawParts.slice(0, 5);
  const commaParts = cleaned
    .split(/,\s+(?=[A-Z])|,\s+(?:and|with)\s+/i)
    .map((part) => part.trim())
    .filter((part) => part.length >= 12);
  return commaParts.length >= 2 ? commaParts.slice(0, 5) : [cleaned];
}

export function fixChronology(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  if (profile.workExperience.length <= 1) return profile;
  const sorted = [...profile.workExperience].sort((a, b) => {
    const aScore = a.isCurrent ? 999912 : parseSortableYearMonth(a.endDate) ?? parseSortableYearMonth(a.startDate) ?? 0;
    const bScore = b.isCurrent ? 999912 : parseSortableYearMonth(b.endDate) ?? parseSortableYearMonth(b.startDate) ?? 0;
    return bScore - aScore;
  });
  const moved = sorted.some((item, idx) => item.id !== profile.workExperience[idx]?.id);
  if (!moved) return profile;
  changes.push({
    checkId: 'ats-chronology',
    label: 'Reverse-chronological work ordering',
    before: profile.workExperience.slice(0, 2).map((w) => w.role || w.company).join(' -> '),
    after: sorted.slice(0, 2).map((w) => w.role || w.company).join(' -> '),
  });
  return { ...profile, workExperience: sorted };
}

export function fixDateConsistency(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  let changed = false;
  const nextWork = profile.workExperience.map((exp) => {
    const nextStart = formatYearMonth(exp.startDate);
    const nextEnd = exp.isCurrent ? exp.endDate : formatYearMonth(exp.endDate);
    if (nextStart !== exp.startDate || nextEnd !== exp.endDate) changed = true;
    return { ...exp, startDate: nextStart, endDate: nextEnd };
  });
  const nextEdu = profile.education.map((edu) => {
    const nextStart = formatYearMonth(edu.startDate);
    const nextEnd = formatYearMonth(edu.endDate);
    if (nextStart !== edu.startDate || nextEnd !== edu.endDate) changed = true;
    return { ...edu, startDate: nextStart, endDate: nextEnd };
  });
  if (!changed) return profile;
  changes.push({
    checkId: 'ats-date-consistency',
    label: 'Date format consistency & completeness',
    before: 'Mixed date formats',
    after: 'Normalized to YYYY-MM across roles and education',
  });
  return { ...profile, workExperience: nextWork, education: nextEdu };
}

export function fixBulletUsage(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  let updatedCount = 0;
  const nextWork = profile.workExperience.map((exp) => {
    const hasBullets = exp.highlights.some((h) => h.trim().length > 0);
    if (hasBullets || exp.summary.trim().length < 40) return exp;
    const bullets = splitProseIntoBullets(exp.summary);
    if (bullets.length === 0) return exp;
    updatedCount += 1;
    return { ...exp, highlights: bullets, summary: '' };
  });
  if (updatedCount === 0) return profile;
  changes.push({
    checkId: 'ats-bullet-usage',
    label: 'Structured bullet usage',
    before: `${updatedCount} role(s) with prose instead of bullets`,
    after: `Converted summary prose into scannable experience bullets across ${updatedCount} role(s)`,
  });
  return { ...profile, workExperience: nextWork };
}

export function fixDuplicateBullets(profile: CareerProfile, changes: QualityFixChange[]): CareerProfile {
  const seen = new Set<string>();
  let removed = 0;
  const nextWork = profile.workExperience.map((exp) => {
    const filtered: string[] = [];
    for (const h of exp.highlights) {
      const norm = h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (!norm || seen.has(norm)) {
        if (norm) removed += 1;
        continue;
      }
      seen.add(norm);
      filtered.push(h);
    }
    return { ...exp, highlights: filtered };
  });
  if (removed === 0) return profile;
  changes.push({
    checkId: 'content-duplicate-bullets',
    label: 'Duplicate & near-duplicate bullets',
    before: `${removed} duplicate bullet(s)`,
    after: `Removed ${removed} duplicate bullet(s)`,
  });
  return { ...profile, workExperience: nextWork };
}

export function fixDesignSafety(
  designConfig: CVDesignConfig,
  checkIds: Set<string>,
  changes: QualityFixChange[],
): CVDesignConfig {
  const next: CVDesignConfig = {
    ...designConfig,
    typography: { ...designConfig.typography },
    layout: {
      ...designConfig.layout,
      marginsMm: { ...designConfig.layout.marginsMm },
    },
  };
  if (checkIds.has('ats-font-legibility')) {
    const typo = next.typography;
    if (typo.fontSizePt < 10 || typo.lineHeight < 1.25) {
      const prev = `${typo.fontSizePt}pt / ${typo.lineHeight}`;
      typo.fontSizePt = Math.max(10, typo.fontSizePt);
      typo.lineHeight = Math.max(1.25, typo.lineHeight);
      changes.push({
        checkId: 'ats-font-legibility',
        label: 'Readable typography & line spacing',
        before: prev,
        after: `${typo.fontSizePt}pt / ${typo.lineHeight}`,
      });
    }
  }
  const m = next.layout.marginsMm;
  const minMargin = Math.min(m.top, m.right, m.bottom, m.left);
  if (checkIds.has('ats-layout-safety') && (!next.atsFriendlyMode || minMargin < 12)) {
    const prev = next.atsFriendlyMode ? `${minMargin}mm margin` : 'Standard visual layout';
    next.atsFriendlyMode = true;
    next.layout.marginsMm = {
      top: Math.max(14, m.top),
      right: Math.max(14, m.right),
      bottom: Math.max(14, m.bottom),
      left: Math.max(14, m.left),
    };
    changes.push({
      checkId: 'ats-layout-safety',
      label: 'ATS parseable layout & margins',
      before: prev,
      after: `ATS-friendly mode · >=${Math.min(next.layout.marginsMm.top, next.layout.marginsMm.right, next.layout.marginsMm.bottom, next.layout.marginsMm.left)}mm margin`,
    });
  }
  return next;
}
