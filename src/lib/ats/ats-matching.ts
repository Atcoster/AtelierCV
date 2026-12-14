const STOP_TOKENS = new Set([
  'and', 'or', 'the', 'for', 'with', 'of', 'in', 'to', 'a', 'an', 'on', 'at', 'by', 'as', 'is', 'from',
  'experience', 'skills', 'skill', 'tools', 'tool', 'knowledge', 'ability', 'strong', 'working', 'understanding',
]);

export const PRESENT_DATE_ALIASES = new Set([
  'present',
  'current',
  'now',
  'actualidad',
  'heden',
  'heute',
  'présent',
]);

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1, january: 1, ene: 1, enero: 1, janv: 1, janvier: 1,
  feb: 2, february: 2, febr: 2, febrero: 2, févr: 2, février: 2,
  mar: 3, march: 3, marzo: 3, mrt: 3, maart: 3, mär: 3, märz: 3, mars: 3,
  apr: 4, april: 4, abr: 4, abril: 4, avr: 4, avril: 4,
  may: 5, mayo: 5, mei: 5, mai: 5,
  jun: 6, june: 6, junio: 6, juni: 6, juin: 6,
  jul: 7, july: 7, julio: 7, juli: 7, juil: 7, juillet: 7,
  aug: 8, august: 8, ago: 8, agosto: 8, augus: 8, août: 8,
  sep: 9, sept: 9, september: 9, septiembre: 9, septembre: 9,
  oct: 10, october: 10, octo: 10, octubre: 10, okt: 10, oktober: 10, octobre: 10,
  nov: 11, november: 11, noviembre: 11, novembre: 11,
  dec: 12, december: 12, dic: 12, diciembre: 12, dez: 12, dezember: 12, déc: 12, décembre: 12,
};

/** Checks whether a term appears in a lowercased corpus on non-alphanumeric boundaries. */
export function matchesBoundaryTerm(corpusLower: string, term: string): boolean {
  const lower = term.trim().toLowerCase();
  if (!lower) return false;
  const escaped = lower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startsAlphaNum = /^[a-z0-9]/.test(lower);
  const endsAlphaNum = /[a-z0-9]$/.test(lower);
  const prefix = startsAlphaNum ? '(?:^|[^a-z0-9])' : '(?:^|[\\s,;/|(\\[{:"\'])';
  const suffix = endsAlphaNum ? '(?:$|[^a-z0-9+#])' : '(?:$|[\\s,;/|)\\]}:."\'!?])';
  return new RegExp(`${prefix}${escaped}${suffix}`, 'i').test(corpusLower);
}

export function getMeaningfulTokens(phrase: string): string[] {
  return phrase
    .toLowerCase()
    .split(/[\s,/|—-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_TOKENS.has(t));
}

export function parseSortableYearMonth(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (PRESENT_DATE_ALIASES.has(trimmed.toLowerCase())) {
    return 999912;
  }

  const isoMatch = /^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/.exec(trimmed);
  if (isoMatch) {
    return Number(isoMatch[1]) * 100 + Math.min(12, Math.max(1, Number(isoMatch[2])));
  }

  const euMatch = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(trimmed);
  if (euMatch) {
    return Number(euMatch[3]) * 100 + Math.min(12, Math.max(1, Number(euMatch[2])));
  }

  const slashMonthYear = /^(\d{1,2})[./-](\d{4})$/.exec(trimmed);
  if (slashMonthYear) {
    return Number(slashMonthYear[2]) * 100 + Math.min(12, Math.max(1, Number(slashMonthYear[1])));
  }

  const monYear = /^([a-zA-Z\u00C0-\u024F.]+)\s+(\d{4})$/.exec(trimmed);
  if (monYear) {
    const monthKey = (monYear[1] ?? '').replace('.', '').toLowerCase();
    const month = MONTH_NAME_MAP[monthKey] ?? 6;
    return Number(monYear[2]) * 100 + month;
  }

  const yearOnly = /^(\d{4})$/.exec(trimmed);
  if (yearOnly) {
    return Number(yearOnly[1]) * 100 + 6;
  }

  return null;
}

export function detectDateStyle(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || PRESENT_DATE_ALIASES.has(trimmed.toLowerCase())) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return 'YYYY-MM-DD';
  if (/^\d{4}-\d{2}$/.test(trimmed)) return 'YYYY-MM';
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(trimmed)) return 'DD.MM.YYYY';
  if (/^\d{1,2}\/\d{4}$/.test(trimmed)) return 'MM/YYYY';
  if (/^[a-zA-Z\u00C0-\u024F.]+\s+\d{4}$/.test(trimmed)) return 'Mon YYYY';
  if (/^\d{4}$/.test(trimmed)) return 'YYYY';
  return 'other';
}

export function matchKeywordSet(corpusLower: string, terms: string[]) {
  const matched: string[] = [];
  const missing: string[] = [];

  for (const kw of terms) {
    const exactMatch = matchesBoundaryTerm(corpusLower, kw);
    const meaningfulTokens = getMeaningfulTokens(kw);
    const matchedTokenCount = meaningfulTokens.filter((t) =>
      matchesBoundaryTerm(corpusLower, t),
    ).length;
    const requiredOverlap =
      meaningfulTokens.length <= 1
        ? 1
        : Math.max(2, Math.ceil(meaningfulTokens.length * 0.65));
    const strongMultiWordMatch =
      !exactMatch && meaningfulTokens.length > 1 && matchedTokenCount >= requiredOverlap;

    if (exactMatch || strongMultiWordMatch) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  const coveragePercent =
    terms.length > 0 ? Math.round((matched.length / terms.length) * 100) : 100;

  return { matched, missing, coveragePercent };
}
