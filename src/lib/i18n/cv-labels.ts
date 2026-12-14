import { parseCvYearMonth } from './date-parse';
import { DEFAULT_LOCALE, LOCALE_META, type AppLocale } from './locales';
import { getDocumentMessages, type DocumentLocaleCatalog } from './messages/documents';

export type CvDocumentLabels = DocumentLocaleCatalog['cvDocument'];
export type CoverLetterDocumentLabels = DocumentLocaleCatalog['coverLetterDocument'];

export interface LocalizedCoverLetterDefaults {
  recipientTitle: string;
  salutation: string;
  signOff: string;
  rePrefix: string;
  dateLabel: string;
  applicantName: string;
  placeholderOpening: string;
  placeholderBody: string;
}

const PRESENT_ALIASES = new Set(['present', 'current', 'now', 'actualidad', 'heden', 'heute', 'présent']);
const WORK_MODE_FALLBACK: Record<'remote' | 'hybrid' | 'onsite', string> = { remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site' };
const WORK_MODE_TOKENS: Record<string, string[]> = { remote: ['remote'], hybrid: ['hybrid'], onsite: ['onsite', 'on-site', 'on site'] };

/**
 * Returns the full localized CV document label catalog from `documents.json`.
 */
export function getLocalizedCvDocumentLabels(
  locale: AppLocale = DEFAULT_LOCALE,
): CvDocumentLabels {
  return getDocumentMessages(locale).cvDocument;
}

/**
 * Returns the localized "Page {current} of {total}" pagination label.
 */
export function getLocalizedPageOfLabel(
  current: number,
  total: number,
  locale: AppLocale = DEFAULT_LOCALE,
): string {
  const template = getDocumentMessages(locale).cvDocument.pageOf;
  return template
    .replace(/\{current\}/g, String(current))
    .replace(/\{total\}/g, String(total));
}

/**
 * Returns the localized section heading for any standard or personality CV section key.
 */
export function getLocalizedSectionTitle(
  sectionKey: string,
  locale: AppLocale = DEFAULT_LOCALE,
): string {
  const sections = getDocumentMessages(locale).cvDocument.sections as Record<string, string>;
  return sections[sectionKey] ?? sectionKey;
}

/**
 * Returns the localized word for ongoing roles ("Present" / "Actualidad" / "Heden" / "Heute" / "Présent").
 */
export function getPresentLabel(locale: AppLocale = DEFAULT_LOCALE): string {
  return getDocumentMessages(locale).cvDocument.present;
}

/**
 * Formats ISO, numeric, and named-month CV dates (e.g. `YYYY-MM`, `December 2025`,
 * `12/2025`, `15 December 2025`) into compact localized short month+year form
 * (`Dec 2025` / `dec 2025` / `dic 2025`) while preserving year-only strings.
 */
export function formatLocalizedCvDate(
  raw: string,
  locale: AppLocale = DEFAULT_LOCALE,
): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (PRESENT_ALIASES.has(trimmed.toLowerCase())) {
    return getPresentLabel(locale);
  }

  const parsed = parseCvYearMonth(trimmed);
  if (!parsed) {
    return trimmed;
  }

  const bcp47 = LOCALE_META[locale]?.bcp47 ?? LOCALE_META.en.bcp47;
  const date = new Date(Date.UTC(parsed.year, parsed.month - 1, 1));
  return new Intl.DateTimeFormat(bcp47, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .format(date)
    .replace(/\.(?=\s+\d{4}$)/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Formats a localized CV date range (e.g., "Apr 2022 – Present" / "apr 2022 – Heden").
 */
export function formatLocalizedDateRange(
  start?: string,
  end?: string,
  isCurrent?: boolean,
  locale: AppLocale = DEFAULT_LOCALE,
): string {
  const startLabel = start ? formatLocalizedCvDate(start, locale) : '';
  const endLabel = isCurrent
    ? getPresentLabel(locale)
    : end
      ? formatLocalizedCvDate(end, locale)
      : '';

  if (startLabel && endLabel) {
    return `${startLabel} – ${endLabel}`;
  }
  return startLabel || endLabel;
}

/**
 * Translates skill and language proficiency enums into localized labels across all 5 locales.
 */
export function getLocalizedProficiency(
  level: string,
  locale: AppLocale = DEFAULT_LOCALE,
): string {
  const trimmed = level.trim();
  if (!trimmed) return '';

  const doc = getDocumentMessages(locale).cvDocument;
  const skillMap = doc.skillProficiency as Record<string, string>;
  const skillMatch = skillMap[trimmed.toLowerCase()];
  if (skillMatch) {
    return skillMatch;
  }

  const langMap = doc.languageProficiency as Record<string, string>;
  const langMatch =
    langMap[trimmed] ??
    Object.entries(langMap).find(
      ([k]) => k.toLowerCase() === trimmed.toLowerCase(),
    )?.[1];
  if (langMatch) {
    return langMatch;
  }

  return trimmed;
}

/**
 * Returns default salutation, sign-off, recipient title, subject prefix, and placeholders for cover letters.
 */
export function getLocalizedCoverLetterDefaults(
  locale: AppLocale = DEFAULT_LOCALE,
): LocalizedCoverLetterDefaults {
  return getDocumentMessages(locale).coverLetterDocument;
}

/**
 * Returns localized label for the verified evidence badge.
 */
export function getVerifiedBadgeLabel(locale: AppLocale = DEFAULT_LOCALE): string {
  return getDocumentMessages(locale).cvDocument.verified;
}

/**
 * Returns localized label for `'remote' | 'hybrid' | 'onsite'` work modes, or `''` when unset.
 */
export function getLocalizedWorkModeLabel(workMode: string | undefined, locale: AppLocale = DEFAULT_LOCALE): string {
  const key = (workMode ?? '').trim().toLowerCase();
  if (key !== 'remote' && key !== 'hybrid' && key !== 'onsite') return '';
  const doc: { present: string; workMode?: Record<string, string> } = getDocumentMessages(locale).cvDocument;
  return doc.workMode?.[key] ?? WORK_MODE_FALLBACK[key];
}

/**
 * Formats a work-experience location alongside its localized work mode without duplicating existing mode text.
 */
export function formatLocationWithWorkMode(location: string | undefined, workMode: string | undefined, locale: AppLocale = DEFAULT_LOCALE): string {
  const loc = (location ?? '').trim();
  const modeLabel = getLocalizedWorkModeLabel(workMode, locale);
  if (!loc && !modeLabel) return '';
  if (!loc) return modeLabel;
  if (!modeLabel) return loc;
  const key = (workMode ?? '').trim().toLowerCase();
  const tokens = [modeLabel, ...(WORK_MODE_TOKENS[key] ?? [])];
  const alreadyPresent = tokens.some((token) => {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'iu').test(loc);
  });
  return alreadyPresent ? loc : `${loc} · ${modeLabel}`;
}
