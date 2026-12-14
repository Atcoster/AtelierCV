const DATE_RANGE_HINT_REGEX =
  /(?:19|20)\d{2}\s*(?:[-–—]|to|bis|au|à|a|tot)\s*(?:(?:19|20)\d{2}|present|current|now|ongoing|heute|aktuell|présent|actualidad|presente|heden|nu)/i;

const NARRATIVE_OPENING_REGEX =
  /^(?:during\s+(?:my|this)|in\s+(?:this|my)\s+(?:role|position)|at\s+this\s+company|i\s+(?:was|have|am|worked|led|built|developed|managed|created|designed)|i['’]ve|we\s+|my\s+|as\s+(?:part\s+of|a\s+)|responsible\s+for|working\s+(?:at|on|with)|while\s+working|focus(?:ed|ing)\s+on|durante\s+(?:mi|este)|en\s+(?:este\s+puesto|mi\s+rol)|fui\s+responsable|estuve\s+a\s+cargo|trabaj[eé]|trabajando\s+en|he\s+|me\s+encargu[eé]|como\s+parte\s+de|mi\s+|tijdens\s+mijn|in\s+deze\s+(?:rol|functie)|ik\s+(?:was|heb|ben|werkte)|verantwoordelijk\s+voor|als\s+onderdeel\s+van|werkend\s+bij|mijn\s+|während\s+meiner|in\s+dieser\s+(?:rolle|position)|ich\s+(?:war|habe|bin)|verantwortlich\s+für|zuständig\s+für|als\s+teil\s+von|meine\s+|au\s+cours\s+de|pendant\s+mon|dans\s+ce\s+(?:rôle|poste)|j['’](?:ai|étais)|je\s+suis|responsable\s+de|en\s+tant\s+que|mon\s+)/iu;

const NARRATIVE_CLAUSE_REGEX =
  /(?:,\s*(?:I|we|he|she|they|my|our|ik|wij|ich|wir|je|nous|yo)\b|\b(?:was|were|am|been)\s+responsible\b|\b(?:responsible\s+for|responsable\s+de|verantwoordelijk\s+voor|verantwortlich\s+für)\b|\b(?:I\s+(?:was|have|had|worked|built|led|developed|managed|created|designed|implemented)|we\s+(?:were|have|built|developed|delivered)|ik\s+(?:was|heb|werkte)|ich\s+(?:war|habe)|j['’]ai\s+\p{L}+)\b)/iu;

const CLAUSE_COMMA_REGEX =
  /,\s*(?:I|we|they|who|which|that|where|while|when|and|but|was|were|is|are|have|has|had|responsible|translating|building|developing|working|managing|leading|creating|implementing|designing|supporting|collaborating|ik|wij|die|waar|ich|wir|je|nous|que|donde|mientras)\b/i;

const PROSE_FRAGMENT_REGEX =
  /\b(?:responsible\s+for|translating|working\s+(?:on|with|at|in)|during\s+my|in\s+this\s+role|as\s+part\s+of|collaborating\s+with|focus(?:ed|ing)\s+on|assisted\s+with|helped\s+with|was\s+responsible|were\s+responsible|my\s+work|this\s+position|fui\s+responsable|tijdens\s+mijn|während\s+meiner|au\s+cours\s+de)\b/i;

const NARRATIVE_VERB_START_REGEX =
  /^(?:worked|helped|assisted|collaborated|contributed|participated|focused|translated|handled|supported|built|created|developed|implemented|designed|managed|led|delivered|improved|reduced|increased|maintained|responsible|working|building|developing|translating|during|while|after|before|when|since)\b/i;

const CLAUSE_VERB_REGEX =
  /\b(?:was|were|is|are|have|has|had|responsible|translating|building|developing|working|creating|implementing|collaborating)\b/i;

const TITLE_OR_ORG_HINT_REGEX =
  /\b(?:engineer|developer|designer|manager|director|lead|architect|analyst|consultant|specialist|coordinator|scientist|officer|founder|cto|ceo|vp|head|intern|associate|researcher|technician|administrator|frontend|backend|full-?stack|software|data|devops|product|marketing|sales|operations|finance|legal|ingenieur|entwickler|berater|leiter|développeur|ingénieur|responsable|desarrollador|ingeniero|ontwikkelaar|inc\.?|ltd\.?|llc|gmbh|b\.?v\.?|corp\.?|ag|s\.?a\.?|s\.?l\.?|group|labs|studio|technologies|systems|solutions|digital|agency|partners|university|institute|hospital|bank|media|builders)\b/i;

const PROSE_STOPWORD_REGEX =
  /\b(?:was|were|been|their|different|into|because|through|translating|working|responsible|during)\b/i;

const DATELESS_DELIMITER_REGEX = /\s(?:at|@|\||—|–|-)\s/i;

const SHORT_CONNECTORS = new Set([
  'of',
  'and',
  'for',
  '&',
  'in',
  'on',
  'to',
  'the',
  'de',
  'van',
  'der',
  'von',
  'et',
  'y',
  'en',
  'via',
]);

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function looksLikeCompactLabel(segment: string): boolean {
  if (PROSE_STOPWORD_REGEX.test(segment)) return false;
  const words = segment.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 7) return false;
  let capitalizedCount = 0;
  for (const rawWord of words) {
    const cleaned = rawWord.replace(/^[([{"']+|[)\]},"'.:;]+$/g, '');
    if (!cleaned) continue;
    if (SHORT_CONNECTORS.has(cleaned.toLowerCase())) continue;
    if (/^[\p{Lu}\d]/u.test(cleaned) || /^i[A-Z]/.test(cleaned)) {
      capitalizedCount += 1;
    } else {
      return false;
    }
  }
  return capitalizedCount > 0;
}

/**
 * Detects wrapped or standalone narrative prose sentences across EN/ES/NL/DE/FR
 * so experience parsers do not mistake prose containing " at " or " - " for job headings.
 */
export function isLikelyProseSentence(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;

  if (/^\p{Ll}(?![A-Z])/u.test(trimmed)) return true;
  if (NARRATIVE_OPENING_REGEX.test(trimmed)) return true;
  if (NARRATIVE_CLAUSE_REGEX.test(trimmed)) return true;
  if (countWords(trimmed) > 11 && !DATE_RANGE_HINT_REGEX.test(trimmed)) return true;

  return false;
}

/**
 * Validates whether a dateless line with a role/company delimiter ("at", "@", "|", "-")
 * is plausibly a concise job heading rather than narrative description prose.
 */
export function isPlausibleDatelessRoleLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 120 || trimmed.endsWith('.')) return false;
  if (isLikelyProseSentence(trimmed)) return false;

  const parts = trimmed
    .split(DATELESS_DELIMITER_REGEX)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length < 2 || parts.length > 3) return false;

  const left = parts[0] ?? '';
  const right = parts[1] ?? '';
  if (!left || !right) return false;
  if (left.length > 58 || right.length > 58) return false;
  if (countWords(left) > 7 || countWords(right) > 7) return false;
  if (CLAUSE_COMMA_REGEX.test(left) || CLAUSE_COMMA_REGEX.test(right)) return false;
  if (PROSE_FRAGMENT_REGEX.test(left) || PROSE_FRAGMENT_REGEX.test(right)) return false;
  if (NARRATIVE_VERB_START_REGEX.test(left)) return false;

  const hasHint = TITLE_OR_ORG_HINT_REGEX.test(left) || TITLE_OR_ORG_HINT_REGEX.test(right);
  if (hasHint) return !PROSE_STOPWORD_REGEX.test(left) && !PROSE_STOPWORD_REGEX.test(right);

  return looksLikeCompactLabel(left) && looksLikeCompactLabel(right);
}

/**
 * Detects an already-imported work experience entry that was mistakenly created
 * from a wrapped prose sentence lacking dates.
 */
export function isSuspiciousProseExperience(exp: {
  role: string;
  company: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}): boolean {
  if (exp.startDate.trim() || exp.endDate.trim() || exp.isCurrent) return false;

  const role = exp.role.trim();
  const company = exp.company.trim();
  if (!role && !company) return false;

  const combined = role && company ? `${role} at ${company}` : role || company;
  if (isLikelyProseSentence(combined) || isLikelyProseSentence(role) || isLikelyProseSentence(company)) {
    return true;
  }

  if (PROSE_FRAGMENT_REGEX.test(role) || PROSE_FRAGMENT_REGEX.test(company)) {
    return true;
  }

  if (company.length > 52 && (/,/.test(company) || CLAUSE_VERB_REGEX.test(company))) {
    return true;
  }

  if (role.length > 52 && (/,/.test(role) || CLAUSE_VERB_REGEX.test(role))) {
    return true;
  }

  return false;
}
