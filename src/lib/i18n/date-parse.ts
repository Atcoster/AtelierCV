const MONTH_LOOKUP: Record<string, number> = {
  jan: 1, january: 1, enero: 1, ene: 1, januari: 1, januar: 1, janvier: 1, janv: 1,
  feb: 2, february: 2, febrero: 2, februari: 2, februar: 2, fevrier: 2, fevr: 2, fev: 2,
  mar: 3, march: 3, marzo: 3, maart: 3, mrt: 3, marz: 3, maerz: 3, mars: 3,
  apr: 4, april: 4, abril: 4, abr: 4, avril: 4, avr: 4,
  may: 5, mayo: 5, mei: 5, mai: 5,
  jun: 6, june: 6, junio: 6, juni: 6, juin: 6,
  jul: 7, july: 7, julio: 7, juli: 7, juillet: 7, juil: 7,
  aug: 8, august: 8, agosto: 8, ago: 8, augustus: 8, aout: 8,
  sep: 9, sept: 9, september: 9, septiembre: 9, setiembre: 9, septembre: 9,
  oct: 10, october: 10, octubre: 10, oktober: 10, okt: 10, octobre: 10,
  nov: 11, november: 11, noviembre: 11, novembre: 11,
  dec: 12, december: 12, diciembre: 12, dic: 12, dezember: 12, dez: 12, decembre: 12,
};

function validYearMonth(year: number, month: number): { year: number; month: number } | null {
  return year >= 1900 && year <= 2100 && month >= 1 && month <= 12 ? { year, month } : null;
}

function lookupMonth(token: string): number | null {
  const clean = token
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\.$/, '')
    .trim()
    .toLowerCase();
  return MONTH_LOOKUP[clean] ?? null;
}

/**
 * Parses ISO dates (`YYYY-MM`, `YYYY-MM-DD`), numeric (`MM/YYYY`, `DD/MM/YYYY`),
 * and named-month dates across EN/ES/NL/DE/FR into `{ year, month }`.
 * Returns `null` for year-only strings (e.g. `"2025"`) or unrecognized inputs.
 */
export function parseCvYearMonth(raw: string): { year: number; month: number } | null {
  const trimmed = raw.trim();
  if (!trimmed || /^\d{4}$/.test(trimmed)) return null;

  const isoYmd = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(trimmed);
  if (isoYmd) {
    const day = Number(isoYmd[3]);
    return day >= 1 && day <= 31 ? validYearMonth(Number(isoYmd[1]), Number(isoYmd[2])) : null;
  }

  const isoYm = /^(\d{4})[-/.](\d{1,2})$/.exec(trimmed);
  if (isoYm) {
    return validYearMonth(Number(isoYm[1]), Number(isoYm[2]));
  }

  const numYm = /^(\d{1,2})[-/.](\d{4})$/.exec(trimmed);
  if (numYm) {
    return validYearMonth(Number(numYm[2]), Number(numYm[1]));
  }

  const numDmy = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(trimmed);
  if (numDmy) {
    const day = Number(numDmy[1]);
    return day >= 1 && day <= 31 ? validYearMonth(Number(numDmy[3]), Number(numDmy[2])) : null;
  }

  const monthFirst = /^([^\d\s,./-]+)\.?(?:\s+\d{1,2}(?:st|nd|rd|th)?,?)?\s+(?:de\s+|van\s+)?(\d{4})$/i.exec(trimmed);
  if (monthFirst) {
    const month = lookupMonth(monthFirst[1]!);
    return month ? validYearMonth(Number(monthFirst[2]), month) : null;
  }

  const dayMonthYear = /^\d{1,2}(?:st|nd|rd|th)?\.?\s+(?:de\s+|van\s+)?([^\d\s,./-]+)\.?\s+(?:de\s+|van\s+)?(\d{4})$/i.exec(trimmed);
  if (dayMonthYear) {
    const month = lookupMonth(dayMonthYear[1]!);
    return month ? validYearMonth(Number(dayMonthYear[2]), month) : null;
  }

  return null;
}

const COMPACT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const PRESENT_ALIASES_SET = new Set(['present', 'current', 'now', 'ongoing', 'actualidad', 'heden', 'heute', 'présent']);

/**
 * Formats named-month dates (e.g. "April 2019", "December 2025") and `YYYY-MM`
 * into compact `Mon YYYY` (`Apr 2019`, `Dec 2025`) while preserving year-only and `DD.MM.YYYY`.
 */
export function formatCompactDateValue(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || /^\d{4}$/.test(trimmed) || /^\d{1,2}[./]\d{1,2}[./]\d{4}$/.test(trimmed)) {
    return trimmed;
  }
  if (PRESENT_ALIASES_SET.has(trimmed.toLowerCase())) {
    return trimmed;
  }
  const parsed = parseCvYearMonth(trimmed);
  if (!parsed) return trimmed;
  const mon = COMPACT_MONTHS[parsed.month - 1];
  return mon ? `${mon} ${parsed.year}` : trimmed;
}
