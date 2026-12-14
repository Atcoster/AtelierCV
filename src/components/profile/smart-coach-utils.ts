import type { CareerProfile, SkillItem, WorkExperienceItem } from '@/types';
import { newItemId } from '@/components/dashboard/formatters';
import { detectSameCompanyMergeCandidates } from './role-merge-utils';
export { mergeExperienceIntoPrevious, mergeSameCompanyRoles } from './role-merge-utils';

export type SmartCoachTab = 'personal' | 'experience' | 'education';
export type SmartCoachSeverity = 'error' | 'warning' | 'info';
export type ContactFieldKey = 'fullName' | 'email' | 'phone' | 'location';
export type SmartCoachItemKind =
  | 'unassigned-items' | 'suspicious-split' | 'missing-contact' | 'duplicate-role' | 'missing-headline'
  | 'missing-summary' | 'weak-role-desc' | 'missing-start-date' | 'missing-end-date' | 'same-company-merge'
  | 'detected-skills' | 'weak-phrasing' | 'lowercase-bullet' | 'missing-work-mode' | 'missing-edu-dates';

export interface SmartCoachItem {
  id: string;
  kind: SmartCoachItemKind;
  severity: SmartCoachSeverity;
  tab: SmartCoachTab;
  targetId: string;
  expId?: string; previousExpId?: string; secondaryExpId?: string; eduId?: string;
  role?: string; secondaryRole?: string; company?: string; prevRoleLabel?: string; mergedRange?: string;
  snippet?: string; chars?: number; phrase?: string;
  missingFields?: ContactFieldKey[]; skills?: string[]; technologies?: string[];
  bulletIndex?: number; bulletText?: string; institution?: string; count?: number;
}

export interface CoachApiResponse {
  action: 'suggest-role-bullets' | 'draft-summary' | 'suggest-skills' | 'polish-bullet';
  mode: 'llm' | 'smart-local';
  providerUsed?: string | null;
  guidance: string; questions: string[]; suggestions: string[]; suggestedHeadline?: string;
}

const SUSPICIOUS_START_RE =
  /^(?:during my|in this role|i was|i have|we |my |as part of|responsible for|working at|durante mi|en este puesto|fui responsable|tijdens mijn|ik was|während|au cours|j['’]ai)\b/i;
const SUSPICIOUS_CLAUSE_RE = /,\s*(?:i|we)\s|\bresponsible for\b/i;
const WEAK_PHRASE_RE = /\b(worked on|responsible for|helped with|assisted with|handled)\b/i;
const LOWERCASE_START_RE = /^[a-zà-öø-ÿ]/;
const LOWERCASE_SKIP_RE = /^(?:https?:|iOS\b|macOS\b|npm\b|gRPC\b|eBay\b)/;
const KNOWN_SKILLS = [
  'TypeScript', 'JavaScript', 'React', 'Next.js', 'Node.js', 'Tailwind CSS', 'HTML', 'CSS',
  'Vue', 'Angular', 'Python', 'SQL', 'PostgreSQL', 'MongoDB', 'Docker', 'AWS', 'Git',
  'GraphQL', 'REST', 'Figma', 'Playwright', 'Vitest', 'Java', 'C#', 'PHP', 'Laravel', 'WordPress',
] as const;

function isSuspiciousSplitRole(exp: WorkExperienceItem): boolean {
  if (exp.startDate.trim() || exp.endDate.trim() || exp.isCurrent) return false;
  const [role, company] = [exp.role.trim(), exp.company.trim()];
  if (!role && !company) return false;
  return SUSPICIOUS_START_RE.test(role) || SUSPICIOUS_START_RE.test(`${role} ${company}`.trim()) || SUSPICIOUS_CLAUSE_RE.test(company) || (company.length > 48 && company.includes(','));
}

const SKILL_ALIASES: Record<string, readonly string[]> = {
  html: ['html5'], css: ['css3', 'scss', 'sass'], rest: ['rest api', 'rest apis', 'restful api', 'restful apis'],
  sql: ['postgresql', 'mysql', 'sqlite', 'mssql', 't-sql', 'pl/sql'], javascript: ['js', 'es6', 'es6+'],
  'node.js': ['node', 'nodejs'], react: ['react.js', 'reactjs'], vue: ['vue.js', 'vuejs'],
};
function collectDetectedSkills(profile: CareerProfile): string[] {
  const existing = new Set(profile.skills.map((s) => s.name.trim().toLowerCase()).filter(Boolean));
  const found = new Map<string, string>();
  const add = (raw: string) => {
    const clean = raw.trim(), key = clean.toLowerCase();
    const aliased = (SKILL_ALIASES[key] ?? []).some((a) => existing.has(a) || found.has(a));
    if (clean.length >= 2 && clean.length <= 40 && !existing.has(key) && !found.has(key) && !aliased) found.set(key, clean);
  };
  profile.workExperience.forEach((e) => e.technologies.forEach(add));
  profile.projects.forEach((p) => p.technologies.forEach(add));
  const corpus = [...profile.workExperience.flatMap((e) => [e.role, e.summary, ...e.highlights]), ...profile.projects.flatMap((p) => [p.name, p.summary, ...p.highlights])].join('\n');
  for (const skill of KNOWN_SKILLS) {
    if (found.size >= 8) break;
    const esc = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?:^|[^a-zA-Z0-9+#.])${esc}(?=$|[^a-zA-Z0-9+#.])`, 'i').test(corpus)) add(skill);
  }
  return Array.from(found.values()).slice(0, 8);
}

export function analyzeProfileCoachItems(profile: CareerProfile): SmartCoachItem[] {
  const items: SmartCoachItem[] = [];
  const suspiciousIds = new Set<string>();
  const seenRoleKeys = new Set<string>();
  const unassignedCount = (profile.unassignedItems ?? []).length;
  if (unassignedCount > 0) {
    items.push({ id: 'unassigned-items', kind: 'unassigned-items', severity: 'warning', tab: 'experience', targetId: 'unassigned-inbox', count: unassignedCount });
  }

  profile.workExperience.forEach((exp, idx) => {
    if (!isSuspiciousSplitRole(exp)) return;
    suspiciousIds.add(exp.id);
    const prev = idx > 0 ? profile.workExperience[idx - 1] : undefined;
    const prevRoleLabel = prev ? [prev.role.trim(), prev.company.trim()].filter(Boolean).join(' — ') : undefined;
    const snippet = [exp.role, exp.company, exp.summary].filter(Boolean).join(' ').trim().slice(0, 110);
    items.push({ id: `suspicious-${exp.id}`, kind: 'suspicious-split', severity: 'error', tab: 'experience', targetId: exp.id, expId: exp.id, previousExpId: prev?.id, role: exp.role.trim(), company: exp.company.trim(), prevRoleLabel, snippet });
  });

  const missingFields: ContactFieldKey[] = [];
  if (!profile.personalDetails.fullName.trim()) missingFields.push('fullName');
  if (!profile.personalDetails.email.trim()) missingFields.push('email');
  if (!profile.personalDetails.phone.trim() && !profile.personalDetails.location.trim()) missingFields.push('phone', 'location');
  if (missingFields.length > 0) items.push({ id: 'missing-contact', kind: 'missing-contact', severity: 'error', tab: 'personal', targetId: 'personal', missingFields });

  const cleanRoles = profile.workExperience.filter((e) => !suspiciousIds.has(e.id));
  for (const exp of cleanRoles) {
    const [role, company] = [exp.role.trim(), exp.company.trim()];
    const key = `${role.toLowerCase()}|${company.toLowerCase()}|${exp.startDate.trim().toLowerCase()}`;
    if ((role || company) && seenRoleKeys.has(key)) items.push({ id: `dup-${exp.id}`, kind: 'duplicate-role', severity: 'warning', tab: 'experience', targetId: exp.id, expId: exp.id, role, company });
    else if (role || company) seenRoleKeys.add(key);
  }

  if (!profile.headline.trim()) items.push({ id: 'missing-headline', kind: 'missing-headline', severity: 'warning', tab: 'personal', targetId: 'summary' });
  if (profile.summary.trim().length < 40) items.push({ id: 'missing-summary', kind: 'missing-summary', severity: 'warning', tab: 'personal', targetId: 'summary' });

  const polishItems: SmartCoachItem[] = [];
  for (const exp of cleanRoles) {
    const [role, company] = [exp.role.trim(), exp.company.trim()];
    const chars = [exp.summary, ...exp.highlights].join(' ').trim().length;
    if (chars < 25) items.push({ id: `weak-desc-${exp.id}`, kind: 'weak-role-desc', severity: 'warning', tab: 'experience', targetId: exp.id, expId: exp.id, role, company, chars, technologies: exp.technologies });
    if (!exp.startDate.trim()) items.push({ id: `missing-start-${exp.id}`, kind: 'missing-start-date', severity: 'warning', tab: 'experience', targetId: exp.id, expId: exp.id, role, company });
    if (!exp.isCurrent && !exp.endDate.trim()) items.push({ id: `missing-end-${exp.id}`, kind: 'missing-end-date', severity: 'info', tab: 'experience', targetId: exp.id, expId: exp.id, role, company });
    const weakIdx = exp.highlights.findIndex((b) => WEAK_PHRASE_RE.test(b));
    if (weakIdx >= 0) polishItems.push({ id: `weak-phrase-${exp.id}-${weakIdx}`, kind: 'weak-phrasing', severity: 'info', tab: 'experience', targetId: exp.id, expId: exp.id, role, company, phrase: WEAK_PHRASE_RE.exec(exp.highlights[weakIdx] ?? '')?.[1] ?? '', bulletIndex: weakIdx, bulletText: (exp.highlights[weakIdx] ?? '').trim() });
    const lowerIdx = exp.highlights.findIndex((b) => { const t = b.trim(); return t.length > 2 && LOWERCASE_START_RE.test(t) && !LOWERCASE_SKIP_RE.test(t); });
    if (lowerIdx >= 0) polishItems.push({ id: `lower-${exp.id}-${lowerIdx}`, kind: 'lowercase-bullet', severity: 'info', tab: 'experience', targetId: exp.id, expId: exp.id, role, company, bulletIndex: lowerIdx, snippet: (exp.highlights[lowerIdx] ?? '').trim().slice(0, 80) });
    if (!exp.workMode && (role || company)) polishItems.push({ id: `work-mode-${exp.id}`, kind: 'missing-work-mode', severity: 'info', tab: 'experience', targetId: exp.id, expId: exp.id, role, company });
  }

  for (const cand of detectSameCompanyMergeCandidates(cleanRoles)) {
    items.push({ id: `same-co-${cand.primaryExpId}-${cand.secondaryExpId}`, kind: 'same-company-merge', severity: 'info', tab: 'experience', targetId: cand.secondaryExpId, expId: cand.primaryExpId, secondaryExpId: cand.secondaryExpId, role: cand.primaryRole, secondaryRole: cand.secondaryRole, company: cand.company, mergedRange: cand.mergedRange });
  }

  const detectedSkills = collectDetectedSkills(profile);
  if (detectedSkills.length > 0) items.push({ id: 'detected-skills', kind: 'detected-skills', severity: 'info', tab: 'education', targetId: 'skills', skills: detectedSkills });
  items.push(...polishItems);

  for (const edu of profile.education) {
    if ((edu.institution.trim() || edu.degree.trim()) && !edu.startDate.trim() && !edu.endDate.trim()) {
      items.push({ id: `edu-dates-${edu.id}`, kind: 'missing-edu-dates', severity: 'info', tab: 'education', targetId: edu.id, eduId: edu.id, institution: edu.institution.trim() || edu.degree.trim() });
    }
  }
  return items;
}

export function applyCoachBullet(profile: CareerProfile, expId: string, bullet: string, replaceIndex?: number): CareerProfile {
  const clean = bullet.trim();
  if (!clean) return profile;
  return {
    ...profile,
    workExperience: profile.workExperience.map((item) => {
      if (item.id !== expId) return item;
      if (typeof replaceIndex === 'number' && replaceIndex >= 0 && replaceIndex < item.highlights.length) return { ...item, highlights: item.highlights.map((h, i) => (i === replaceIndex ? clean : h)) };
      const existing = item.highlights.map((h) => h.trim()).filter(Boolean);
      return existing.some((h) => h.toLowerCase() === clean.toLowerCase()) ? item : { ...item, highlights: [...existing, clean] };
    }),
  };
}

export function applyCoachBullets(profile: CareerProfile, expId: string, bullets: string[]): CareerProfile {
  return bullets.reduce((acc, bullet) => applyCoachBullet(acc, expId, bullet), profile);
}

export function addDetectedSkills(profile: CareerProfile, skillNames: string[]): CareerProfile {
  const existing = new Set(profile.skills.map((s) => s.name.trim().toLowerCase()));
  const additions: SkillItem[] = [];
  for (const raw of skillNames) {
    const name = raw.trim();
    const key = name.toLowerCase();
    if (!name || existing.has(key)) continue;
    existing.add(key);
    additions.push({ id: newItemId('sk'), name, category: 'Core', proficiency: 'proficient', sourceRefs: [{ sourceType: 'manual', confidence: 1 }] });
  }
  return additions.length === 0 ? profile : { ...profile, skills: [...profile.skills, ...additions] };
}

export function fixLowercaseBullet(profile: CareerProfile, expId: string, bulletIndex: number): CareerProfile {
  return {
    ...profile,
    workExperience: profile.workExperience.map((item) => {
      if (item.id !== expId || bulletIndex < 0 || bulletIndex >= item.highlights.length) return item;
      const trimmed = (item.highlights[bulletIndex] ?? '').trim();
      return trimmed ? { ...item, highlights: item.highlights.map((h, i) => (i === bulletIndex ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : h)) } : item;
    }),
  };
}

export function buildCoachProfileSnapshot(profile: CareerProfile) {
  return {
    headline: profile.headline.slice(0, 200), summary: profile.summary.slice(0, 1500),
    roles: profile.workExperience.slice(0, 12).map((r) => ({ role: r.role.slice(0, 160), company: r.company.slice(0, 160), summary: r.summary.slice(0, 600), highlights: r.highlights.filter((h) => h.trim()).slice(0, 8).map((h) => h.slice(0, 300)), technologies: r.technologies.slice(0, 15).map((t) => t.slice(0, 60)) })),
    skills: profile.skills.map((s) => s.name.slice(0, 60)).filter(Boolean).slice(0, 60),
    education: profile.education.slice(0, 8).map((e) => ({ degree: e.degree.slice(0, 160), institution: e.institution.slice(0, 160) })),
  };
}
