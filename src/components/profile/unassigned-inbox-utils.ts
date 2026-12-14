import type {
  AdditionalSection, CareerProfile, EducationItem, LanguageItem, ProjectItem,
  SkillItem, UnassignedImportItem, WorkExperienceItem,
} from '@/types';
import { newItemId } from '@/components/dashboard/formatters';
import type { ContactFieldKey, SmartCoachItem } from './smart-coach-utils';

export type CoachTranslateFn = (key: string, params?: Record<string, string | number>) => string;
const MANUAL_REFS = [{ sourceType: 'manual' as const, confidence: 1 }];
const CONTACT_KEYS: Record<ContactFieldKey, string> = {
  fullName: 'profile.fieldFullName', email: 'profile.fieldEmail',
  phone: 'profile.fieldPhone', location: 'profile.fieldLocation',
};

function removeUnassigned(profile: CareerProfile, itemId: string): UnassignedImportItem[] {
  return (profile.unassignedItems ?? []).filter((item) => item.id !== itemId);
}

/** Appends text to the chosen/latest role or creates a new role if `__new__` or empty. */
export function assignUnassignedToExperience(
  profile: CareerProfile,
  itemId: string,
  text: string,
  expId?: string,
): CareerProfile {
  const clean = text.trim();
  const unassignedItems = removeUnassigned(profile, itemId);
  if (!clean) return { ...profile, unassignedItems };

  if (expId === '__new__' || profile.workExperience.length === 0) {
    const fresh: WorkExperienceItem = {
      id: newItemId('exp'), company: '', role: '', location: '', workMode: '',
      employmentType: 'Full-time', startDate: '', endDate: '', isCurrent: false,
      summary: '', highlights: [clean], technologies: [], metrics: [], sourceRefs: MANUAL_REFS,
    };
    return { ...profile, workExperience: [fresh, ...profile.workExperience], unassignedItems };
  }

  const targetId = (expId ? profile.workExperience.find((e) => e.id === expId)?.id : undefined) ?? profile.workExperience[0]!.id;
  return {
    ...profile,
    unassignedItems,
    workExperience: profile.workExperience.map((exp) => {
      if (exp.id !== targetId) return exp;
      const existing = exp.highlights.map((h) => h.trim()).filter(Boolean);
      return existing.some((h) => h.toLowerCase() === clean.toLowerCase()) ? exp : { ...exp, highlights: [...existing, clean] };
    }),
  };
}

/** Creates a new `ProjectItem` from unassigned text and removes the inbox entry. */
export function assignUnassignedToProject(profile: CareerProfile, itemId: string, text: string): CareerProfile {
  const clean = text.trim();
  const unassignedItems = removeUnassigned(profile, itemId);
  if (!clean) return { ...profile, unassignedItems };
  const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
  const first = lines[0] ?? clean;
  const fresh: ProjectItem = {
    id: newItemId('prj'),
    name: first.length <= 90 ? first : `${first.slice(0, 87)}...`,
    role: '', organization: '', startDate: '', endDate: '', url: '',
    summary: lines.length > 1 ? lines.slice(1).join('\n') : first.length > 90 ? clean : '',
    highlights: [], technologies: [], sourceRefs: MANUAL_REFS,
  };
  return { ...profile, projects: [...profile.projects, fresh], unassignedItems };
}

/** Creates a new `EducationItem` from unassigned text and removes the inbox entry. */
export function assignUnassignedToEducation(profile: CareerProfile, itemId: string, text: string): CareerProfile {
  const clean = text.trim();
  const unassignedItems = removeUnassigned(profile, itemId);
  if (!clean) return { ...profile, unassignedItems };
  const fresh: EducationItem = {
    id: newItemId('edu'), institution: '', degree: clean, fieldOfStudy: '', location: '',
    startDate: '', endDate: '', gpaOrGrade: '', honors: '', coursework: [], sourceRefs: MANUAL_REFS,
  };
  return { ...profile, education: [...profile.education, fresh], unassignedItems };
}

/** Splits skills on `,`, `·`, `|`, `/`, or newline, deduplicates, and appends to `profile.skills`. */
export function assignUnassignedToSkills(profile: CareerProfile, itemId: string, text: string): CareerProfile {
  const unassignedItems = removeUnassigned(profile, itemId);
  const existing = new Set(profile.skills.map((s) => s.name.trim().toLowerCase()).filter(Boolean));
  const additions: SkillItem[] = [];
  for (const raw of text.split(/[,·|/\n]+/)) {
    const name = raw.trim();
    const key = name.toLowerCase();
    if (!name || existing.has(key)) continue;
    existing.add(key);
    additions.push({ id: newItemId('sk'), name, category: 'Core', proficiency: 'proficient', sourceRefs: MANUAL_REFS });
  }
  return { ...profile, skills: additions.length > 0 ? [...profile.skills, ...additions] : profile.skills, unassignedItems };
}

/** Splits unassigned multi-language lines into separate `LanguageItem`s preserving each CV proficiency. */
export function assignUnassignedToLanguages(profile: CareerProfile, itemId: string, text: string): CareerProfile {
  const unassignedItems = removeUnassigned(profile, itemId);
  const pairs: Array<{ language: string; profRaw: string }> = [];
  for (const m of text.matchAll(/([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.-]{1,28}?)\s*\(([^)]+)\)/g)) pairs.push({ language: m[1]!.trim(), profRaw: m[2]!.trim() });
  if (pairs.length === 0) {
    for (const seg of text.split(/[,;\n·|]+/).map((s) => s.trim()).filter(Boolean)) {
      const parts = seg.split(/[:–—-]/);
      pairs.push({ language: (parts[0] ?? seg).trim(), profRaw: parts.slice(1).join(' ').trim() });
    }
  }
  const mapProf = (raw: string): LanguageItem['proficiency'] => {
    const v = raw.toLowerCase();
    if (/native|nativ|moeder|mutter|natif/.test(v)) return 'Native';
    if (/bilingual|biling|tweeta|zweispr|c2/.test(v)) return 'Bilingual';
    if (/full\s*prof|fluent|fluido|courant|vloei|flie|verhand|c1/.test(v)) return 'Full Professional';
    if (/working|intermed|b2|b1/.test(v)) return 'Professional Working';
    if (/limit|basic|notion|a2/.test(v)) return 'Limited Working';
    return /elem|begin|a1/.test(v) ? 'Elementary' : 'Full Professional';
  };
  const seen = new Set(profile.languages.map((l) => l.language.trim().toLowerCase()).filter(Boolean));
  const additions: LanguageItem[] = [];
  for (const { language, profRaw } of pairs) {
    const key = language.toLowerCase();
    if (language && language.length <= 36 && !seen.has(key)) { seen.add(key); additions.push({ id: newItemId('lng'), language, proficiency: mapProf(profRaw), sourceRefs: MANUAL_REFS }); }
  }
  return { ...profile, languages: additions.length > 0 ? [...profile.languages, ...additions] : profile.languages, unassignedItems };
}

/** Appends unassigned text to `profile.summary` and removes the inbox entry. */
export function assignUnassignedToSummary(profile: CareerProfile, itemId: string, text: string): CareerProfile {
  const clean = text.trim();
  const unassignedItems = removeUnassigned(profile, itemId);
  if (!clean) return { ...profile, unassignedItems };
  const summary = profile.summary.trim() ? `${profile.summary.trim()}\n${clean}` : clean;
  return { ...profile, summary, unassignedItems };
}

/** Adds unassigned text into a matching or new `AdditionalSection` and removes the inbox entry. */
export function assignUnassignedToAdditionalSection(
  profile: CareerProfile,
  itemId: string,
  text: string,
  title?: string,
): CareerProfile {
  const clean = text.trim();
  const unassignedItems = removeUnassigned(profile, itemId);
  if (!clean) return { ...profile, unassignedItems };

  const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
  const entry = {
    id: newItemId('add'),
    title: (lines[0] ?? clean).slice(0, 120),
    subtitle: '', date: '', url: '',
    description: lines.length > 1 ? lines.slice(1).join('\n') : clean.length > 120 ? clean : '',
  };
  const sectionTitle = title?.trim() || 'Additional';
  const matchIdx = profile.additionalSections.findIndex((s) => s.title.trim().toLowerCase() === sectionTitle.toLowerCase());
  if (matchIdx >= 0) {
    return {
      ...profile,
      unassignedItems,
      additionalSections: profile.additionalSections.map((sec, idx) => (idx === matchIdx ? { ...sec, items: [...sec.items, entry] } : sec)),
    };
  }
  const fresh: AdditionalSection = { id: newItemId('sec'), sectionType: 'custom', title: sectionTitle, items: [entry], sourceRefs: MANUAL_REFS };
  return { ...profile, unassignedItems, additionalSections: [...profile.additionalSections, fresh] };
}

/** Removes an unassigned item from `profile.unassignedItems`. */
export function dismissUnassignedItem(profile: CareerProfile, itemId: string): CareerProfile {
  return { ...profile, unassignedItems: removeUnassigned(profile, itemId) };
}

/** Updates the editable text of an unassigned item in `profile.unassignedItems`. */
export function updateUnassignedItemText(profile: CareerProfile, itemId: string, text: string): CareerProfile {
  return {
    ...profile,
    unassignedItems: (profile.unassignedItems ?? []).map((item) => (item.id === itemId ? { ...item, text } : item)),
  };
}

/** Resolves localized title, description, and optional hint for any `SmartCoachItem`. */
export function resolveCoachItemCopy(item: SmartCoachItem, t: CoachTranslateFn) {
  const role = item.role || t('profile.untitledRole');
  const company = item.company || t('profile.untitledRole');
  const map: Record<SmartCoachItem['kind'], { title: string; desc: string; hint?: string }> = {
    'unassigned-items': { title: t('profile.coachIssueUnassignedTitle', { count: item.count ?? 1 }), desc: t('profile.coachIssueUnassignedDesc') },
    'suspicious-split': { title: t('profile.coachIssueSuspiciousSplitTitle', { label: item.role || item.company || role }), desc: t('profile.coachIssueSuspiciousSplitDesc', { snippet: item.snippet || '' }), hint: item.prevRoleLabel ? t('profile.coachIssueSuspiciousSplitAction', { prevRole: item.prevRoleLabel }) : undefined },
    'missing-contact': { title: t('profile.coachIssueMissingContactTitle', { missing: (item.missingFields ?? []).map((f) => t(CONTACT_KEYS[f])).join(', ') }), desc: t('profile.coachIssueMissingContactDesc') },
    'duplicate-role': { title: t('profile.coachIssueDuplicateRoleTitle', { role }), desc: t('profile.coachIssueDuplicateRoleDesc', { role, company: item.company ?? '' }) },
    'missing-headline': { title: t('profile.coachIssueMissingHeadlineTitle'), desc: t('profile.coachIssueMissingHeadlineDesc') },
    'missing-summary': { title: t('profile.coachIssueMissingSummaryTitle'), desc: t('profile.coachIssueMissingSummaryDesc') },
    'weak-role-desc': { title: t('profile.coachIssueWeakDescTitle', { role }), desc: t('profile.coachIssueWeakDescDesc', { chars: item.chars ?? 0 }) },
    'missing-start-date': { title: t('profile.coachIssueMissingStartTitle', { role }), desc: t('profile.coachIssueMissingStartDesc', { company }) },
    'missing-end-date': { title: t('profile.coachIssueMissingEndTitle', { role }), desc: t('profile.coachIssueMissingEndDesc', { company }) },
    'detected-skills': { title: t('profile.coachIssueDetectedSkillsTitle', { count: item.skills?.length ?? 0 }), desc: t('profile.coachIssueDetectedSkillsDesc', { skills: (item.skills ?? []).join(', ') }) },
    'weak-phrasing': { title: t('profile.coachIssueWeakPhrasingTitle', { role }), desc: t('profile.coachIssueWeakPhrasingDesc', { phrase: item.phrase ?? '' }) },
    'lowercase-bullet': { title: t('profile.coachIssueLowercaseBulletTitle', { role }), desc: t('profile.coachIssueLowercaseBulletDesc', { snippet: item.snippet ?? '' }) },
    'same-company-merge': { title: t('profile.coachIssueSameCompanyTitle', { company }), desc: t('profile.coachIssueSameCompanyDesc', { role, otherRole: item.secondaryRole ?? role, range: item.mergedRange ?? '' }) },
    'missing-work-mode': { title: t('profile.coachIssueMissingWorkModeTitle', { role }), desc: t('profile.coachIssueMissingWorkModeDesc') },
    'missing-edu-dates': { title: t('profile.coachIssueMissingEducationDatesTitle', { institution: item.institution ?? '' }), desc: t('profile.coachIssueMissingEducationDatesDesc') },
  };
  return map[item.kind];
}
