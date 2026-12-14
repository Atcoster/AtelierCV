import { extractWorkMode } from './lossless-capture';

const CORP_ABBREV_END_REGEX =
  /(?:\b(?:Inc|Ltd|Co|Corp|LLC|LLP|GmbH|A\.?G|P\.?L\.?C|Pty|Assoc|Bros|Intl|Univ|Dept|Jr|Sr|Dr|St|No|S\.?A|S\.?L|B\.?V|N\.?V)\.?|\b[A-Z]\.[A-Z]\.)$/i;

const STANDALONE_LOCATIONS = new Set([
  'netherlands', 'the netherlands', 'nederland', 'germany', 'deutschland', 'spain', 'españa',
  'france', 'belgium', 'belgië', 'belgique', 'switzerland', 'schweiz', 'suisse',
  'united kingdom', 'uk', 'england', 'scotland', 'ireland', 'united states', 'usa', 'canada',
  'portugal', 'italy', 'italia', 'austria', 'österreich', 'sweden', 'norway', 'denmark',
  'finland', 'poland', 'czech republic', 'czechia', 'luxembourg', 'australia', 'new zealand',
  'singapore', 'japan', 'india', 'brazil', 'mexico', 'colombia', 'argentina', 'chile',
  'curaçao', 'curacao', 'aruba', 'bonaire', 'suriname', 'the randstad', 'randstad',
  'remote', 'remoto', 'hybrid', 'híbrido', 'on-site', 'onsite', 'presencial',
  'worldwide', 'europe', 'emea', 'global',
]);

const GEO_COMMA_REGEX =
  /^[A-Z\p{Lu}][\p{L}\s.'-]{1,36}(?:,\s*[A-Z\p{Lu}][\p{L}\s.'-]{1,36}){1,2}(?:\s*[·|]\s*(?:Remote|Hybrid|On-?site|Remoto|Híbrido|Presencial|Op afstand|Hybride|Op locatie))?$/u;

const GEO_AREA_REGEX =
  /^(?:Greater\s+)?[A-Z\p{Lu}][\p{L}\s.'-]{1,34}\s+(?:Area|Bay Area|Metro Area|Region|Province|Metropole|Umgebung)$/u;

const ACTION_PARAGRAPH_START_REGEX =
  /^(?:Developed|Designed|Worked|Collaborated|Contributed|Provided|Delivered|Implemented|Managed|Ensured|Built|Led|Architected|Created|Maintained|Supported|Improved|Reduced|Increased|Automated|Engineered|Spearheaded|Owned|Optimized|Launched|Established|Integrated|Translated|Pioneered|Orchestrated|Refactored|Mentored|I\s+(?:was|have|built|developed|led|designed|worked)|At\s+[A-Z]|During\s+my|As\s+a\b)/;

const EXPLICIT_TOOLS_CLAUSE_REGEX =
  /(?:Techniques and tools used|The techniques I did used are the following|Tools used|Technologies used|Tech stack used)\s*:?\s+([^.]+)/gi;

const TECH_CANONICAL_LEXICON: ReadonlyArray<[RegExp, string]> = [
  [/\bReact Native\b/i, 'React Native'],
  [/\bReact(?:\.js|JS)?\b/, 'React'],
  [/\bNext\.?js\b/i, 'Next.js'],
  [/\bVue(?:\.js)?\b/i, 'Vue'],
  [/\bAngular\b/i, 'Angular'],
  [/\bTypeScript\b/i, 'TypeScript'],
  [/\b(?:Vanilla )?JavaScript\b|\bES6\+?\b/i, 'JavaScript'],
  [/\bHTML\s*\(?5\)?\b/i, 'HTML5'],
  [/\bCSS\s*\(?3\)?\b/i, 'CSS3'],
  [/\bSCSS\b/i, 'SCSS'],
  [/\bSASS\b/i, 'SASS'],
  [/\bTailwind\s*CSS\b/i, 'Tailwind CSS'],
  [/\bMaterial\s*UI\b|\bMUI\b/, 'Material UI'],
  [/\bshadcn\/ui\b/i, 'shadcn/ui'],
  [/\bBootstrap\b/i, 'Bootstrap'],
  [/\bVite\b/, 'Vite'],
  [/\bWebpack\b/i, 'Webpack'],
  [/\bRedux Toolkit\b/i, 'Redux Toolkit'],
  [/\bRedux\b/, 'Redux'],
  [/\bZustand\b/i, 'Zustand'],
  [/\bTanStack Query\b/i, 'TanStack Query'],
  [/\bTanStack Router\b/i, 'TanStack Router'],
  [/\bTanStack Table\b/i, 'TanStack Table'],
  [/\bNode\.?js\b/i, 'Node.js'],
  [/\bExpress\.?JS\b/i, 'ExpressJS'],
  [/\bGraphQL\b/i, 'GraphQL'],
  [/\bRESTful?\s+APIs?\b/i, 'REST APIs'],
  [/\bWebSockets?\b/i, 'WebSockets'],
  [/\bSocket\.io\b/i, 'Socket.io'],
  [/\bAxios\b/i, 'Axios'],
  [/\bKotlin\b/i, 'Kotlin'],
  [/\bKtor\b/i, 'Ktor'],
  [/\bSpring Boot\b/i, 'Spring Boot'],
  [/\bPython\b/i, 'Python'],
  [/\bDjango\b/i, 'Django'],
  [/\bFastAPI\b/i, 'FastAPI'],
  [/\bPHP\b/, 'PHP'],
  [/\bLaravel\b/i, 'Laravel'],
  [/\bWordPress\b/i, 'WordPress'],
  [/\bjQuery\b/i, 'jQuery'],
  [/\bIonic\b/i, 'Ionic'],
  [/\bFirebase\b/i, 'Firebase'],
  [/\bPostgreSQL\b/i, 'PostgreSQL'],
  [/\bMySQL\b/i, 'MySQL'],
  [/\bMongoDB\b/i, 'MongoDB'],
  [/\bRedis\b/i, 'Redis'],
  [/\bSQLite\b/i, 'SQLite'],
  [/\bDocker\b/i, 'Docker'],
  [/\bKubernetes\b/i, 'Kubernetes'],
  [/\bCI\/CD\b/i, 'CI/CD'],
  [/\bAzure DevOps\b/i, 'Azure DevOps'],
  [/\bMicrosoft Azure\b/i, 'Microsoft Azure'],
  [/\bGit\b/, 'Git'],
  [/\bAWS\b/, 'AWS'],
  [/\bPlaywright\b/i, 'Playwright'],
  [/\bVitest\b/i, 'Vitest'],
  [/\bJest\b/, 'Jest'],
  [/\bCypress\b/i, 'Cypress'],
  [/\bFigma\b/i, 'Figma'],
  [/\bPhotoshop\b/i, 'Photoshop'],
  [/\bIllustrator\b/i, 'Illustrator'],
  [/\bInDesign\b/i, 'InDesign'],
  [/\bXML\b/, 'XML'],
];

/** Distinguishes real sentence-ending periods from corporate abbreviations like Inc., Ltd., or B.V. */
export function endsWithSentencePeriod(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.endsWith('.')) return false;
  return !CORP_ABBREV_END_REGEX.test(trimmed);
}

/** Recognizes geographic locations across 1-3 comma parts and standalone countries without mistaking companies. */
export function isSmartLocationLine(
  line: string,
  roleHintRegex: RegExp,
  companyHintRegex: RegExp,
): boolean {
  const cleaned = line.replace(/\u00a0/g, ' ').trim();
  if (!cleaned || cleaned.length > 72) return false;
  if (/@|https?:\/\/|www\./i.test(cleaned)) return false;
  if (endsWithSentencePeriod(cleaned)) return false;
  if (companyHintRegex.test(cleaned) || roleHintRegex.test(cleaned)) return false;

  if (STANDALONE_LOCATIONS.has(cleaned.toLowerCase())) return true;
  if (GEO_COMMA_REGEX.test(cleaned)) return true;
  if (GEO_AREA_REGEX.test(cleaned)) return true;

  const modeInfo = extractWorkMode(cleaned);
  if (!modeInfo.workMode) return false;
  if (!modeInfo.cleaned) return true;
  if (companyHintRegex.test(modeInfo.cleaned) || roleHintRegex.test(modeInfo.cleaned)) return false;
  return (
    STANDALONE_LOCATIONS.has(modeInfo.cleaned.toLowerCase()) ||
    GEO_COMMA_REGEX.test(modeInfo.cleaned) ||
    GEO_AREA_REGEX.test(modeInfo.cleaned) ||
    /^[A-Z\p{Lu}][\p{L}\s.'-]{1,40}$/u.test(modeInfo.cleaned)
  );
}

/** Returns true when a prose continuation line begins a distinct LinkedIn achievement paragraph. */
export function isParagraphOpeningLine(prevLine: string, nextLine: string): boolean {
  if (!prevLine.trim().endsWith('.')) return false;
  return ACTION_PARAGRAPH_START_REGEX.test(nextLine.trim());
}

/** Promotes multi-paragraph role descriptions into highlights while keeping every word intact. */
export function promoteParagraphsToHighlights(
  paragraphs: string[],
  existingHighlights: string[],
): { summary: string; highlights: string[] } {
  const cleanParas = paragraphs.map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (existingHighlights.length > 0) {
    return { summary: cleanParas.join(' '), highlights: existingHighlights };
  }
  if (cleanParas.length >= 2) {
    return { summary: '', highlights: cleanParas };
  }
  return { summary: cleanParas[0] ?? '', highlights: [] };
}

function normalizeTechName(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (/^HTML\s*\(?5\)?$/i.test(clean)) return 'HTML5';
  if (/^CSS\s*\(?3\)?$/i.test(clean)) return 'CSS3';
  if (/^Vanilla JavaScript$/i.test(clean)) return 'JavaScript';
  if (/^MYSQL$/i.test(clean)) return 'MySQL';
  if (/^Indesign$/i.test(clean)) return 'InDesign';
  if (/^Java\s*Script$/i.test(clean)) return 'JavaScript';
  return clean;
}

/** Deterministically extracts canonical technology names from role descriptions and bullet points. */
export function extractRoleTechnologies(text: string, existing: string[] = []): string[] {
  const results = [...existing];
  const seen = new Set(existing.map((t) => t.trim().toLowerCase()));
  const addTech = (name: string) => {
    const clean = normalizeTechName(name);
    const key = clean.toLowerCase();
    if (!clean || clean.length < 2 || clean.length > 40 || seen.has(key)) return;
    seen.add(key);
    results.push(clean);
  };

  for (const [regex, canonical] of TECH_CANONICAL_LEXICON) {
    if (regex.test(text)) addTech(canonical);
  }
  for (const match of text.matchAll(EXPLICIT_TOOLS_CLAUSE_REGEX)) {
    const tokens = (match[1] ?? '').split(/,\s*|\s+and\s+|\s*&\s*/i);
    for (const token of tokens) {
      const cleaned = token.replace(/^[.:;\s]+|[.:;\s]+$/g, '');
      if (cleaned && !/\s/.test(cleaned) && cleaned.length <= 28) addTech(cleaned);
    }
  }
  if (seen.has('redux toolkit')) {
    return results.filter((t) => t.toLowerCase() !== 'redux');
  }
  return results.slice(0, 20);
}
