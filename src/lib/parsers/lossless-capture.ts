import type { CareerProfile, UnassignedImportItem, UnassignedTarget, WorkMode } from '@/types';
import { makeId } from './reconstructor/helpers';

export interface ExplicitOrphan {
  text: string;
  sourceHint: string;
  reason: string;
}

const HYBRID_PAT =
  '(?<!(?:web|mobile|native|cloud|multi)\\s*[\\/\\-]\\s*)(?:semi[-\\s]?presencial|h[ií]brido|hybride|hybrid)(?!\\s+(?:apps?|mobile|cloud|architecture|framework|model|search|rendering|solution|engine|system|web|native|approach|database|network|car|vehicle)\\b)';
const REMOTE_PAT =
  '100%\\s*remoto|fully\\s+remote|remote[-\\s]?first|op\\s+afstand|thuiswerken|t[eé]l[eé]travail|distanciel|home\\s*office|teletrabajo|remoto|remote';
const ONSITE_PAT = 'on[-\\s]?site|in[-\\s]?office|op\\s+locatie|vor\\s+ort|sur\\s+site|presencial';
const ALL_MODES_PAT = `${HYBRID_PAT}|${REMOTE_PAT}|${ONSITE_PAT}`;
const HYBRID_RE = new RegExp(`(?<![\\p{L}\\d])(?:${HYBRID_PAT})(?![\\p{L}\\d])`, 'iu');
const REMOTE_RE = new RegExp(`(?<![\\p{L}\\d])(?:${REMOTE_PAT})(?![\\p{L}\\d])`, 'iu');
const ONSITE_RE = new RegExp(`(?<![\\p{L}\\d])(?:${ONSITE_PAT})(?![\\p{L}\\d])`, 'iu');
const PAREN_MODE_RE = new RegExp(`\\s*[(\\[]\\s*(?:${ALL_MODES_PAT})\\s*[)\\]]`, 'giu');
const DELIM_MODE_RE = new RegExp(`(?:^|\\s*[·|,;/–—-]\\s*)(?:${ALL_MODES_PAT})(?=\\s*(?:[·|,;/–—-]|$))`, 'giu');
const LEAD_MODE_RE = new RegExp(`^(?:${ALL_MODES_PAT})\\s*[·|,;/–—-]+\\s*`, 'giu');

const KNOWN_STANDARD_HEADER_REGEX =
  /^(summary|professional summary|executive summary|profile|about|about me|career objective|objective|overview|profil|über mich|kurzprofil|zusammenfassung|à propos|résumé|profil professionnel|acerca de|perfil|resumen|over mij|profiel|samenvatting|experience|work experience|professional experience|employment|employment history|career history|work history|berufserfahrung|beruflicher werdegang|werdegang|praxiserfahrung|expérience|expérience professionnelle|expériences|parcours professionnel|experiencia|experiencia laboral|experiencia profesional|werkervaring|ervaring|education|academic background|academic history|qualifications|degrees|ausbildung|studium|bildungsweg|bildung|formation|études|éducation|educación|formación|formación académica|opleiding|opleidingen|onderwijs|skills|core competencies|competencies|technical skills|top skills|key skills|technologies|areas of expertise|kenntnisse|fähigkeiten|kompetenzen|fachkompetenzen|it-kenntnisse|top-kenntnisse|compétences|compétences techniques|compétences clés|principales compétences|habilidades|aptitudes|aptitudes principales|conocimientos|vaardigheden|belangrijkste vaardigheden|competenties|certifications|licenses & certifications|licenses and certifications|certificates|credentials|zertifikate|zertifizierungen|lizenzen & zertifikate|licences et certifications|certificaciones|licencias y certificaciones|certificaten|certificeringen|languages|language proficiency|spoken languages|sprachen|sprachkenntnisse|langues|idiomas|talen|taalkennis|projects|selected projects|key projects|open source|portfolio|projekte|ausgewählte projekte|projets|proyectos|projecten|volunteer|volunteering|volunteer experience|community|civic involvement|ehrenamt|ehrenamtliches engagement|bénévolat|voluntariado|vrijwilligerswerk|recommendations|endorsements|testimonials|references|empfehlungen|referenzen|recommandations|recomendaciones|aanbevelingen|publications|selected publications|papers|articles|publikationen|veröffentlichungen|publicaciones|publicaties|awards|honors|honors-awards|honors & awards|auszeichnungen|preise|ehrungen|distinctions|prix|premios|reconocimientos|onderscheidingen|speaking|talks|conferences|presentations|vorträge|konferenzen|conférences|charlas|presentaties|interests|hobbies|hobbies & interests|personal interests|interessen|hobbys|centres d'intérêt|loisirs|intereses|interesses|strengths|core strengths|key strengths|stärken|points forts|fortalezas|sterke punten|key achievements|achievements|accomplishments|highlights|erfolge|réalisations|logros|prestaties|contact|kontakt|coordonnées|contactar|contactgegevens|curriculum vitae|resume|cv)$/i;
const CHROME_SKIP_REGEX =
  /^(?:skip to main content|home|my network|jobs|messaging|notifications|me|for business|open to|add profile section|enhance profile|resources|analytics|private to you|contact info|show credential|show project|show all.*|see all.*|endorsed by .*|\d+\s+endorsements?|\d[\d,+]*\s+(?:connections|followers)|[….]{1,3}\s*see more|1st|2nd|3rd|page \d+ of \d+|(?:full-time|part-time|contract|freelance|internship|self-employed)?\s*[·|]?\s*(?:\d+\s+(?:yrs?|years?|jahre?|mos?|months?|monate?|ans?|mois)\s*)+)$/i;
const UNKNOWN_SECTION_KEYWORD_REGEX =
  /\b(courses?|bootcamps?|training|workshops?|tools?|tooling|driving\s+licen[cs]e|driver'?s?\s+licen[cs]e|clearance|patents?|memberships?|affiliations?|seminars?|extracurricular|activities|extra|additional|miscellaneous|other|cursos?|herramientas|permiso\s+de\s+conducir|licencia\s+de\s+conducir|cursussen|rijbewijs|kurse|weiterbildung|werkzeuge|führerschein|sonstiges|outils|permis\s+de\s+conduire|autres)\b/i;
const HEADER_CONNECTORS = new Set(['&', 'and', 'or', 'of', 'for', 'de', 'y', 'en', 'et', 'und', 'van']);
const CHROME_FRAGMENT_REGEX =
  /^(?:linkedIn|personal|portfolio|mobile|home|work|company|blog|full-?time|part-?time|contract|freelance|internship|self-employed|present|current|now|heute|présent|actualidad|heden|native(?:\s+or\s+bilingual(?:\s+proficiency)?)?|bilingual|fluent|full professional(?:\s+proficiency)?|professional working(?:\s+proficiency)?|limited working(?:\s+proficiency)?|elementary(?:\s+proficiency)?|competencia\s+(?:biling[üu]e\s+o\s+nativa|profesional(?:\s+completa)?|b[áa]sica(?:\s+profesional)?)|moedertaal\s+of\s+tweetalig|volledige\s+professionele\s+vaardigheid|muttersprache(?:\s+oder\s+zweisprachig)?|comp[eé]tence\s+bilingue\s+ou\s+natale|verhandlungssicher|fließend|courant|natif|nativo|fluido|moedertaal|vloeiend|proficiency|a1|a2|b1|b2|c1|c2|issued|expires|credential id|skills|technologies|tech stack|tools|stack|coursework|relevant coursework|modules|grade|gpa|cgpa|honors|distinction|remote|remoto|teletrabajo|hybrid|h[ií]brido|hybride|on-?site|presencial|op afstand|thuiswerken|t[eé]l[eé]travail|distanciel|home\s*office|op locatie|vor ort|sur site|in-?office)$/i;

const HINT_TARGET_RULES: Array<[RegExp, UnassignedTarget]> = [
  [/(experience|work|role|employment|career|beruf|werkervaring|experiencia|expérience)/i, 'workExperience'],
  [/(project|open\s*source|portfolio|proyect|projekt)/i, 'projects'],
  [/(education|course|bootcamp|training|school|degree|curso|opleiding|cursus|ausbildung|weiterbildung|formation)/i, 'education'],
  [/(language|idioma|taal|sprache|langue)/i, 'languages'],
  [/(skill|tool|stack|tech|competenc|kenntnis|vaardighe|werkzeug|outil|herramienta)/i, 'skills'],
  [/(summary|about|profile|bio|objective|profil|resumen|samenvatting)/i, 'summary'],
];
const TEXT_TARGET_RULES: Array<[RegExp, UnassignedTarget]> = [
  [/\((?:native|bilingual|fluent|full professional|professional working|limited working|elementary|a1|a2|b1|b2|c1|c2)[^)]*\)/i, 'languages'],
  [/https?:\/\/|github\.com|gitlab\.com|\b(?:built|open[- ]source|project|prototype|repository)\b/i, 'projects'],
  [/\b(?:course|bootcamp|certificate|diploma|b\.?sc|m\.?sc|university|academy|coursera|udemy|workshop|training|curso|cursus|zertifikat)\b/i, 'education'],
  [/^(?:[A-Za-z0-9.+#-]{1,24}\s*[,·|;/]\s*){2,}[A-Za-z0-9.+#-]{1,24}$/, 'skills'],
  [/\b(?:led|managed|engineered|architected|reduced|increased|deployed|revenue|latency|\d+%)\b/i, 'workExperience'],
  [/\b(?:years of experience|specializing in|passionate about|seeking)\b/i, 'summary'],
];

function norm(text: string): string {
  return text.toLowerCase().replace(/^\s*(?:[-•●▪◦*]|\d+[.)])\s+/, '')
    .replace(/(?:https?:\/\/)?\bwww\./g, '').replace(/https?:\/\//g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

/** Extracts normalized work mode (EN/ES/NL/DE/FR) and strips redundant tokens from location/header text. */
export function extractWorkMode(text: string): { workMode: WorkMode; cleaned: string } {
  const raw = text.trim();
  if (!raw) return { workMode: '', cleaned: '' };
  const workMode: WorkMode = HYBRID_RE.test(raw) ? 'hybrid'
    : REMOTE_RE.test(raw) ? 'remote' : ONSITE_RE.test(raw) ? 'onsite' : '';
  if (!workMode) return { workMode: '', cleaned: raw };
  const cleaned = raw
    .replace(PAREN_MODE_RE, '').replace(DELIM_MODE_RE, '').replace(LEAD_MODE_RE, '')
    .replace(/^[\s,|·;/–—-]+|[\s,|·;/–—-]+$/g, '').replace(/\s{2,}/g, ' ').trim();
  return { workMode, cleaned };
}

/** Detects standalone non-standard section headers while excluding known standard CV sections. */
export function detectUnknownSectionHeader(line: string): string | null {
  const raw = line.trim();
  if (!raw || /:\s+\S/.test(raw) || /^[-•●▪◦*]/.test(raw) || raw.endsWith('.')) return null;
  const cleaned = raw.replace(/^[\s#*•●▪◦\-–—\p{Extended_Pictographic}\uFE0F]+/u, '').replace(/[:\-–—_]+$/, '').trim();
  if (!cleaned || cleaned.length < 3 || cleaned.length > 48 || /@|https?:\/\/|www\.|\d|[,;|()/]/i.test(cleaned)) return null;
  if (KNOWN_STANDARD_HEADER_REGEX.test(cleaned) || CHROME_SKIP_REGEX.test(cleaned)) return null;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 4) return null;
  const allTitleOrCaps = words.every((w) => HEADER_CONNECTORS.has(w.toLowerCase()) || /^[\p{Lu}][\p{L}&'’-]*$/u.test(w));
  if (!allTitleOrCaps) return null;
  const isAllCaps = cleaned === cleaned.toUpperCase() && /\p{Lu}/u.test(cleaned);
  return raw.endsWith(':') || isAllCaps || UNKNOWN_SECTION_KEYWORD_REGEX.test(cleaned) ? cleaned : null;
}

/** Suggests the most likely structured CareerProfile destination for an unassigned import item. */
export function inferUnassignedTarget(text: string, sourceHint: string): UnassignedTarget {
  for (const [regex, target] of HINT_TARGET_RULES) if (regex.test(sourceHint)) return target;
  const trimmed = text.trim();
  for (const [regex, target] of TEXT_TARGET_RULES) if (regex.test(trimmed)) return target;
  return 'additionalSections';
}

function buildProfileCorpus(profile: CareerProfile): string {
  const pd = profile.personalDetails;
  const parts: string[] = [
    pd.fullName, pd.preferredName ?? '', pd.email, pd.phone, pd.location, pd.website, pd.linkedinUrl,
    pd.githubUrl, pd.portfolioUrl, ...pd.links.map((l) => l.url), profile.headline, profile.summary,
    ...profile.workExperience.flatMap((e) => [e.company, e.role, e.location, e.workMode ?? '', e.employmentType, e.startDate, e.endDate, e.summary, ...e.highlights, ...e.technologies, ...e.metrics]),
    ...profile.education.flatMap((e) => [e.institution, e.degree, e.fieldOfStudy, e.location, e.startDate, e.endDate, e.gpaOrGrade, e.honors, ...e.coursework]),
    ...profile.skills.flatMap((s) => [s.name, s.category]),
    ...profile.certifications.flatMap((c) => [c.name, c.issuer, c.issueDate, c.expiryDate, c.credentialId, c.credentialUrl]),
    ...profile.languages.flatMap((l) => [l.language, l.proficiency, l.cefrLevel ?? '']),
    ...profile.projects.flatMap((p) => [p.name, p.role, p.organization, p.startDate, p.endDate, p.url, p.summary, ...p.highlights, ...p.technologies]),
    ...profile.volunteer.flatMap((v) => [v.organization, v.role, v.cause, v.startDate, v.endDate, v.summary, ...v.highlights]),
    ...profile.recommendations.flatMap((r) => [r.authorName, r.authorTitle, r.authorCompany, r.quote]),
    ...profile.additionalSections.flatMap((s) => [s.title, ...s.items.flatMap((i) => [i.title, i.subtitle, i.date, i.description, i.url])]),
    ...(profile.keyAchievements ?? []).flatMap((a) => [a.title, a.metric, a.description]),
    ...(profile.strengths ?? []).flatMap((s) => [s.title, s.description]),
    ...(profile.interests ?? []).map((i) => i.label),
  ];
  return parts.map(norm).filter(Boolean).join(' | ');
}

function isLineCovered(line: string, corpus: string): boolean {
  const nLine = norm(line);
  if (!nLine || nLine.length < 6 || corpus.includes(nLine)) return true;
  const cleaned = line
    .replace(/^(?:Skills|Technologies|Tech Stack|Tools|Stack|Coursework|Relevant Coursework|Modules|Grade|GPA|CGPA|Honors|Distinction)\s*:\s*/i, '')
    .replace(/\b(?:Issued|Ausgestellt|Délivré|Expedido|Expires|Gültig bis|Expire|Credential ID|Zertifikats-ID)\b\s*:?/gi, ' ')
    .replace(/\b(?:Jan|Feb|Mar|Mär|Mrt|Apr|Avr|Abr|May|Mai|Mei|Jun|Jul|Aug|Ago|Sep|Oct|Okt|Nov|Dec|Dez|Déc|Dic)[a-z.]*\s+\d{4}/gi, ' ')
    .replace(/\b\d{4}-\d{2}\b|\b(?:19|20)\d{2}\b/g, ' ')
    .replace(/\(\s*\d+\s+(?:yrs?|years?|mos?|months?|jahre?|monate?|ans?|mois)[^)]*\)/gi, ' ')
    .replace(/\s+(?:at|@)\s+/gi, ' | ');
  const segments = cleaned.split(/[|·,;—–()\n]+|\s+[-/]\s+/).map((s) => s.trim()).filter(Boolean);
  if (segments.length === 0) return true;
  const meaningful = segments.filter((seg) => !CHROME_FRAGMENT_REGEX.test(seg) && norm(seg).length >= 3);
  return meaningful.length > 0 && meaningful.every((seg) => corpus.includes(norm(seg)));
}

/** Returns true when a raw line or unassigned snippet is already represented in structured profile data. */
export function isTextCoveredByProfile(line: string, profile: CareerProfile): boolean {
  return isLineCovered(line, buildProfileCorpus(profile));
}

/** Filters out unassigned items that were already absorbed into structured profile fields. */
export function filterAbsorbedUnassignedItems(items: UnassignedImportItem[], profile: CareerProfile): UnassignedImportItem[] {
  const corpus = buildProfileCorpus(profile);
  return items.filter((item) => !isLineCovered(item.text, corpus));
}

export { normalizeLoadedProfile } from './profile-normalizer';

/** Collects explicit orphans and any meaningful unplaced raw lines into deduplicated unassigned items. */
export function collectLosslessUnassignedItems(
  rawText: string,
  profile: CareerProfile,
  explicitOrphans: ExplicitOrphan[],
): UnassignedImportItem[] {
  const corpus = buildProfileCorpus(profile);
  const items: UnassignedImportItem[] = [];
  const seen = new Set<string>();
  const addItem = (text: string, sourceHint: string, reason: string) => {
    const clean = text.replace(/^\s*(?:[-•●▪◦*]|\d+[.)])\s+/, '').trim();
    const key = norm(clean);
    if (!key || clean.length < 6 || seen.has(key) || items.length >= 40) return;
    seen.add(key);
    items.push({ id: makeId('una'), text: clean, sourceHint, suggestedTarget: inferUnassignedTarget(clean, sourceHint), reason });
  };

  for (const orphan of explicitOrphans) addItem(orphan.text, orphan.sourceHint, orphan.reason);

  let currentHint = 'Document';
  let pendingProse: string[] = [];
  const flushProse = () => {
    if (pendingProse.length === 0) return;
    addItem(pendingProse.join(' '), currentHint, 'unplaced-text');
    pendingProse = [];
  };

  for (const rawLine of rawText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || CHROME_SKIP_REGEX.test(trimmed)) { flushProse(); continue; }
    const strippedHeader = trimmed.replace(/^[\s#*•●▪◦\-–—]+|[:\-–—_]+$/g, '').trim();
    if (KNOWN_STANDARD_HEADER_REGEX.test(strippedHeader)) { flushProse(); currentHint = strippedHeader; continue; }
    const unknownHeader = detectUnknownSectionHeader(trimmed);
    if (unknownHeader) { flushProse(); currentHint = unknownHeader; continue; }
    if (isLineCovered(trimmed, corpus)) { flushProse(); continue; }
    if (/^\s*(?:[-•●▪◦*]|\d+[.)])\s+/.test(rawLine)) { flushProse(); addItem(trimmed, currentHint, 'unplaced-bullet'); }
    else pendingProse.push(trimmed);
  }
  flushProse();
  return items;
}
