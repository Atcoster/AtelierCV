import { formatCompactDateValue } from '@/lib/i18n/date-parse';
import type { CareerProfile, WorkExperienceItem } from '@/types';
import { extractRoleTechnologies } from './linkedin-intelligence';
import { isTextCoveredByProfile } from './lossless-capture';

const ACTION_SENTENCE_SPLIT_REGEX =
  /(?<=[.!?])\s+(?=(?:Developed|Designed|Worked|Collaborated|Contributed|Provided|Delivered|Implemented|Managed|Ensured|Built|Led|Architected|Created|Maintained|Supported|Improved|Reduced|Increased|Automated|Engineered|Spearheaded|Owned|Optimized|Launched|Established|Integrated|Translated|Pioneered|Orchestrated|Refactored|Mentored|I\s+(?:was|have|built|developed|led|designed|worked)|At\s+[A-Z]|During\s+my|As\s+a\b))/;

function splitWallSummaryToHighlights(exp: WorkExperienceItem): {
  summary: string;
  highlights: string[];
  promoted: boolean;
} {
  if (exp.highlights.length > 0 || !exp.summary.trim()) {
    return { summary: exp.summary, highlights: exp.highlights, promoted: false };
  }
  const byBlank = exp.summary
    .split(/\n{2,}/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (byBlank.length >= 2) {
    return { summary: '', highlights: byBlank, promoted: true };
  }
  const single = byBlank[0] ?? exp.summary.trim();
  if (single.length >= 160) {
    const sentences = single.split(ACTION_SENTENCE_SPLIT_REGEX).map((s) => s.trim()).filter(Boolean);
    if (sentences.length >= 2) {
      return { summary: '', highlights: sentences, promoted: true };
    }
  }
  return { summary: exp.summary, highlights: exp.highlights, promoted: false };
}

/** Auto-compacts dates, splits long LinkedIn summary walls, backfills role technologies, and prunes stale unassigned items. */
export function normalizeLoadedProfile(profile: CareerProfile): {
  profile: CareerProfile;
  changed: boolean;
} {
  let changed = false;
  const cd = (v: string) => {
    const next = formatCompactDateValue(v);
    if (next !== v) changed = true;
    return next;
  };

  const workExperience = profile.workExperience.map((exp) => {
    const startDate = cd(exp.startDate);
    const endDate = cd(exp.endDate);
    const split = splitWallSummaryToHighlights(exp);
    if (split.promoted) changed = true;
    const roleCorpus = [split.summary, ...split.highlights].join(' ');
    const technologies =
      exp.technologies.length === 0 && roleCorpus.trim().length > 0
        ? extractRoleTechnologies(roleCorpus)
        : exp.technologies;
    if (technologies !== exp.technologies && technologies.length > 0) changed = true;
    return {
      ...exp,
      startDate,
      endDate,
      summary: split.summary,
      highlights: split.highlights,
      technologies: technologies.length > 0 ? technologies : exp.technologies,
    };
  });

  const baseProfile: CareerProfile = {
    ...profile,
    workExperience,
    education: profile.education.map((e) => ({
      ...e,
      startDate: cd(e.startDate),
      endDate: cd(e.endDate),
    })),
    projects: profile.projects.map((p) => ({
      ...p,
      startDate: cd(p.startDate),
      endDate: cd(p.endDate),
    })),
    volunteer: profile.volunteer.map((v) => ({
      ...v,
      startDate: cd(v.startDate),
      endDate: cd(v.endDate),
    })),
    certifications: profile.certifications.map((c) => ({
      ...c,
      issueDate: cd(c.issueDate),
      expiryDate: cd(c.expiryDate),
    })),
  };

  const nextUnassigned = (baseProfile.unassignedItems ?? []).filter((item) => {
    if (item.reason === 'unplaced-text' && isTextCoveredByProfile(item.text, baseProfile)) {
      changed = true;
      return false;
    }
    return true;
  });

  return {
    profile: changed ? { ...baseProfile, unassignedItems: nextUnassigned } : profile,
    changed,
  };
}
