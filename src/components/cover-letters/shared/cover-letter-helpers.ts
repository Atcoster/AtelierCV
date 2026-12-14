import { LOCALE_META, type AppLocale } from '@/lib/i18n';
import {
  BUILT_IN_COVER_LETTER_TEMPLATES,
  customToCoverLetterTemplate,
  getLocalizedCoverLetterTemplate,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import type { CustomCoverLetterTemplate } from '@/types';

/**
 * Merges user-created custom cover letter templates with localized built-in templates.
 */
export function mergeCoverLetterTemplates(
  customTemplates: CustomCoverLetterTemplate[],
  locale: AppLocale,
): CoverLetterTemplate[] {
  return [
    ...customTemplates.map((custom) => customToCoverLetterTemplate(custom, locale)),
    ...BUILT_IN_COVER_LETTER_TEMPLATES.map((tpl) =>
      getLocalizedCoverLetterTemplate(tpl, locale),
    ),
  ];
}

/**
 * Formats an ISO timestamp as a localized short date (e.g. "9 Dec 2026").
 */
export function formatLocalizedShortDate(
  iso: string | null | undefined,
  locale: AppLocale,
): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const bcp47 = LOCALE_META[locale]?.bcp47 ?? LOCALE_META.en.bcp47;
  return new Intl.DateTimeFormat(bcp47, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
