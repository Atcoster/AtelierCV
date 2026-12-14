import type { CareerProfile, PersonalDetails } from '@/types';
import { parseCvYearMonth } from '@/lib/i18n/date-parse';

export type PersonNameComparison = 'exact' | 'strong' | 'weak' | 'conflict' | 'empty';
const DUMMY_EMAIL_RE = /^demo-.*@ephemeral\.ateliercv\.studio$/i;
const HONORIFICS = new Set(['dr', 'prof', 'ir', 'ing', 'mr', 'mrs', 'ms', 'mx', 'phd', 'md', 'mba', 'msc', 'bsc', 'jr', 'sr', 'ii', 'iii']);
const LEGAL_SUFFIX_RE = /(?:,\s*|\s+)(?:inc|llc|ltd|corp|corporation|bv|nv|gmbh|ag|sas|sarl|sa|srl|spa|sl|plc|pty|co|company)$/;
const SKILL_ALIASES: Record<string, string> = {
  js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript',
  node: 'Node.js', nodejs: 'Node.js', 'node.js': 'Node.js', reactjs: 'React', 'react.js': 'React', react: 'React',
  nextjs: 'Next.js', 'next.js': 'Next.js', vuejs: 'Vue', 'vue.js': 'Vue', vue: 'Vue', angularjs: 'Angular', angular: 'Angular',
  html: 'HTML5', html5: 'HTML5', css: 'CSS3', css3: 'CSS3', postgres: 'PostgreSQL', postgresql: 'PostgreSQL',
  tailwind: 'Tailwind CSS', tailwindcss: 'Tailwind CSS', k8s: 'Kubernetes', kubernetes: 'Kubernetes',
  py: 'Python', python: 'Python', 'c#': 'C#', csharp: 'C#', cpp: 'C++', 'c++': 'C++', figma: 'Figma',
};
const LANGUAGE_MAP: Record<string, string> = Object.fromEntries(
  ([
    ['english', 'english,inglés,ingles,engels,englisch,anglais'],
    ['spanish', 'spanish,español,espanol,spaans,spanisch,espagnol'],
    ['dutch', 'dutch,neerlandés,neerlandes,nederlands,niederländisch,néerlandais'],
    ['german', 'german,alemán,aleman,duits,deutsch,allemand'],
    ['french', 'french,francés,frances,frans,französisch,français'],
    ['portuguese', 'portuguese,portugués,portugues,portugees,portugiesisch,portugais'],
    ['italian', 'italian,italiano,italiaans,italienisch,italien'],
    ['papiamento', 'papiamento,papiamentu'],
  ] as const).flatMap(([canon, list]) => list.split(',').map((w) => [w, canon] as const)),
);

const foldUmlauts = (token: string): string => token.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
function areTokensCompatible(a: string | null | undefined, b: string | null | undefined, normalizeFn: (v?: string | null) => string, minLen: number): boolean {
  const [ka, kb] = [normalizeFn(a), normalizeFn(b)];
  if (!ka || !kb) return false;
  if (ka === kb) return true;
  const [shorter, longer] = ka.length <= kb.length ? [ka, kb] : [kb, ka];
  return shorter.length >= minLen && (longer.startsWith(`${shorter} `) || longer.endsWith(` ${shorter}`) || longer.includes(` ${shorter} `));
}

export function hasSubstantialCareerData(profile: CareerProfile | null | undefined): boolean {
  if (!profile) return false;
  return Boolean(
    profile.headline.trim() || profile.summary.trim() || profile.workExperience.length || profile.education.length ||
    profile.skills.length || profile.projects.length || profile.certifications.length || profile.languages.length || profile.volunteer.length,
  );
}

export function normalizeEmailKey(raw?: string | null): string {
  const email = (raw ?? '').trim().toLowerCase();
  if (!email || email === 'local@ateliercv.local' || email === 'demo@ateliercv.studio' || DUMMY_EMAIL_RE.test(email)) return '';
  return email.replace(/\+[^@]*@(gmail\.com|googlemail\.com)$/, '@$1');
}

export function normalizePhoneKey(raw?: string | null): string {
  const digits = (raw ?? '').replace(/(?:\s*(?:ext\.?|x)\s*\d+\s*)$/i, '').replace(/\D/g, '');
  if (digits.length < 7) return '';
  const tail = digits.slice(-8);
  if (/^(\d)\1+$/.test(tail) || tail === '12345678' || tail === '87654321' || digits === '1234567' || digits === '7654321') return '';
  return tail;
}

export function extractLinkedInSlug(personalDetails?: Pick<PersonalDetails, 'linkedinUrl' | 'links'> | null): string {
  if (!personalDetails) return '';
  for (const url of [personalDetails.linkedinUrl, ...(personalDetails.links ?? []).map((l) => l.url)]) {
    const match = /linkedin\.com\/in\/([^/?#]+)/i.exec(url ?? '');
    if (!match?.[1]) continue;
    let decoded = match[1];
    try { decoded = decodeURIComponent(match[1]); } catch { decoded = match[1]; }
    const slug = decoded.replace(/\/en\/?$/i, '').replace(/\/+$/, '').trim().toLowerCase();
    if (slug) return slug;
  }
  return '';
}

export function normalizePersonNameTokens(raw?: string | null): string[] {
  let clean = (raw ?? '').trim().replace(/\s+(?:[—–|]|-\s+).*$/, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const commaIdx = clean.indexOf(',');
  if (commaIdx > 0) {
    const [left, right] = [clean.slice(0, commaIdx).trim(), clean.slice(commaIdx + 1).trim()];
    const rightTokens = right.toLowerCase().replace(/\./g, '').split(/\s+/).filter(Boolean);
    if (rightTokens.length > 0 && !rightTokens.every((t) => HONORIFICS.has(t))) clean = `${right} ${left}`;
  }
  return clean.toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/).filter((t) => Boolean(t) && !HONORIFICS.has(t));
}

export function comparePersonNames(a?: string | null, b?: string | null): PersonNameComparison {
  const [ta, tb] = [normalizePersonNameTokens(a).map(foldUmlauts), normalizePersonNameTokens(b).map(foldUmlauts)];
  if (ta.length === 0 || tb.length === 0) return 'empty';
  if (ta.length === tb.length && ta.every((t, i) => t === tb[i])) return 'exact';
  if (ta.length >= 2 && tb.length >= 2) {
    const [fA, fB] = [ta[0]!, tb[0]!];
    if (!(fA === fB || (fA.length === 1 && fB.startsWith(fA)) || (fB.length === 1 && fA.startsWith(fB)))) return 'conflict';
    if (ta[ta.length - 1] === tb[tb.length - 1]) return 'strong';
    const [shorter, longer] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
    let idx = 0;
    let matched = 0;
    for (const token of shorter) {
      const found = longer.indexOf(token, idx);
      if (found >= 0) { matched += 1; idx = found + 1; }
    }
    return matched >= 2 ? 'strong' : 'conflict';
  }
  const [shorter, longer] = ta.length === 1 ? [ta, tb] : [tb, ta];
  return shorter[0] === longer[0] ? 'weak' : 'conflict';
}

export function normalizeCompanyKey(raw?: string | null): string {
  let key = (raw ?? '').replace(/\./g, '').toLowerCase().replace(/\s+/g, ' ').replace(/,+$/, '').trim();
  while (key) {
    const stripped = key.replace(LEGAL_SUFFIX_RE, '').replace(/,+$/, '').trim();
    if (!stripped || stripped === key) break;
    key = stripped;
  }
  return key;
}
export const areCompaniesCompatible = (a?: string | null, b?: string | null): boolean =>
  areTokensCompatible(a, b, normalizeCompanyKey, 4);

export function normalizeSchoolKey(raw?: string | null): string {
  return (raw ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}
export const areSchoolsCompatible = (a?: string | null, b?: string | null): boolean =>
  areTokensCompatible(a, b, normalizeSchoolKey, 6);

export function normalizeSkillCanonical(raw?: string | null): { key: string; display: string; isAliased: boolean } {
  const trimmed = (raw ?? '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return { key: '', display: '', isAliased: false };
  const lower = trimmed.toLowerCase();
  const aliased = SKILL_ALIASES[lower];
  return aliased
    ? { key: aliased.toLowerCase(), display: aliased, isAliased: true }
    : { key: lower, display: trimmed, isAliased: false };
}

export const normalizeLanguageKey = (raw?: string | null): string =>
  LANGUAGE_MAP[(raw ?? '').trim().toLowerCase().replace(/\s+/g, ' ')] ?? (raw ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

export function normalizeDateKey(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const ym = parseCvYearMonth(trimmed);
  if (ym) return `${ym.year}-${String(ym.month).padStart(2, '0')}`;
  return /^\d{4}$/.test(trimmed) ? trimmed : '';
}
