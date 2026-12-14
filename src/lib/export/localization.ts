import type { CoverLetter, CVDesignConfig, CVDocument } from '@/types';
import {
  formatLocalizedCvDate,
  formatLocalizedDateRange,
  getLocalizedCoverLetterDefaults,
  getLocalizedProficiency,
  getLocalizedSectionTitle,
} from '@/lib/i18n/cv-labels';
import { LOCALE_META, normalizeLocale, type AppLocale } from '@/lib/i18n/locales';

export {
  formatLocalizedCvDate,
  formatLocalizedDateRange,
  getLocalizedCoverLetterDefaults,
  getLocalizedProficiency,
  getLocalizedSectionTitle,
};

const EXTENDED_SECTION_KEYS = [
  'keyAchievements',
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
] as const;

export interface ExportMetaLabels {
  technologies: string;
  grade: string;
  honors: string;
  coursework: string;
  expires: string;
  inConnector: string;
}

const EXPORT_META_LABELS: Record<AppLocale, ExportMetaLabels> = {
  en: {
    technologies: 'Technologies',
    grade: 'Grade',
    honors: 'Honors',
    coursework: 'Coursework',
    expires: 'exp.',
    inConnector: 'in',
  },
  es: {
    technologies: 'Tecnologías',
    grade: 'Calificación',
    honors: 'Menciones',
    coursework: 'Materias',
    expires: 'vence',
    inConnector: 'en',
  },
  nl: {
    technologies: 'Technologieën',
    grade: 'Cijfer',
    honors: 'Onderscheiding',
    coursework: 'Vakken',
    expires: 'geldig t/m',
    inConnector: 'in',
  },
  de: {
    technologies: 'Technologien',
    grade: 'Note',
    honors: 'Auszeichnung',
    coursework: 'Schwerpunkte',
    expires: 'gültig bis',
    inConnector: 'in',
  },
  fr: {
    technologies: 'Technologies',
    grade: 'Mention / Note',
    honors: 'Distinctions',
    coursework: 'Cours principaux',
    expires: 'exp.',
    inConnector: 'en',
  },
};

export function resolveCvLocale(cv: CVDocument): AppLocale {
  return normalizeLocale(cv.designConfig.documentLocale ?? 'en');
}

export function resolveCoverLetterLocale(
  letter: CoverLetter,
  design?: CVDesignConfig,
): AppLocale {
  return normalizeLocale(letter.content.documentLocale ?? design?.documentLocale ?? 'en');
}

export function getExportMetaLabels(locale: AppLocale): ExportMetaLabels {
  return EXPORT_META_LABELS[locale] ?? EXPORT_META_LABELS.en;
}

export function getEffectiveSectionOrder(cv: CVDocument): string[] {
  const seen = new Set(cv.designConfig.sectionOrder);
  const appendedExtended = EXTENDED_SECTION_KEYS.filter((key) => !seen.has(key));
  const appendedCustom = cv.designConfig.customSections
    .filter((sec) => !seen.has(`custom:${sec.id}`) && !seen.has(sec.id))
    .map((sec) => `custom:${sec.id}`);
  return [...cv.designConfig.sectionOrder, ...appendedExtended, ...appendedCustom];
}

export function isSectionHidden(hidden: Set<string>, sectionKey: string): boolean {
  if (hidden.has(sectionKey)) return true;
  if (sectionKey.startsWith('custom:')) {
    return hidden.has(sectionKey.slice(7));
  }
  return hidden.has(`custom:${sectionKey}`);
}

export function formatLocalizedCoverLetterDate(
  raw: string,
  locale: AppLocale,
): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return trimmed;
  const bcp47 = LOCALE_META[locale]?.bcp47 ?? LOCALE_META.en.bcp47;
  return new Intl.DateTimeFormat(bcp47, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function resolveCoverLetterText(letter: CoverLetter, locale: AppLocale) {
  const c = letter.content;
  const defaults = getLocalizedCoverLetterDefaults(locale);

  const recipientTitle = !c.recipientTitle?.trim()
    ? defaults.recipientTitle
    : locale !== 'en' && c.recipientTitle.trim() === 'Hiring Team'
      ? defaults.recipientTitle
      : c.recipientTitle.trim();

  const salutation = !c.salutation?.trim()
    ? defaults.salutation
    : locale !== 'en' && c.salutation.trim() === 'Dear Hiring Team,'
      ? defaults.salutation
      : c.salutation.trim();

  const signOff = !c.signOff?.trim()
    ? defaults.signOff
    : locale !== 'en' && c.signOff.trim() === 'Sincerely,'
      ? defaults.signOff
      : c.signOff.trim();

  const dateLine = c.dateLine ? formatLocalizedCoverLetterDate(c.dateLine, locale) : '';

  const reLine = letter.roleTitle?.trim()
    ? `${defaults.rePrefix} ${letter.roleTitle.trim()}`
    : '';

  return {
    dateLine,
    recipientTitle,
    salutation,
    signOff,
    reLine,
    defaults,
  };
}
