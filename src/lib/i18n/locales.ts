import { z } from 'zod';

export const SUPPORTED_LOCALES = ['en', 'es', 'nl', 'de', 'fr'] as const;

export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export const AppLocaleSchema = z.enum(SUPPORTED_LOCALES);

export const DEFAULT_LOCALE: AppLocale = 'en';

export const LOCALE_COOKIE_NAME = 'atelier_locale';
export const LOCALE_STORAGE_KEY = 'atelier-locale';

export interface LocaleMeta {
  code: 'EN' | 'ES' | 'NL' | 'DE' | 'FR';
  nativeName: string;
  bcp47: string;
}

export const LOCALE_META: Record<AppLocale, LocaleMeta> = {
  en: {
    code: 'EN',
    nativeName: 'English',
    bcp47: 'en-US',
  },
  es: {
    code: 'ES',
    nativeName: 'Español',
    bcp47: 'es-ES',
  },
  nl: {
    code: 'NL',
    nativeName: 'Nederlands',
    bcp47: 'nl-NL',
  },
  de: {
    code: 'DE',
    nativeName: 'Deutsch',
    bcp47: 'de-DE',
  },
  fr: {
    code: 'FR',
    nativeName: 'Français',
    bcp47: 'fr-FR',
  },
};

/**
 * Normalizes arbitrary locale strings (e.g. 'en-GB', 'nl_BE', 'de-AT', 'fr')
 * into a supported AppLocale, falling back to DEFAULT_LOCALE ('en').
 */
export function normalizeLocale(input?: string | null): AppLocale {
  if (!input) return DEFAULT_LOCALE;
  const cleaned = input.trim().toLowerCase().replace(/_/g, '-');
  if (!cleaned) return DEFAULT_LOCALE;

  const exact = AppLocaleSchema.safeParse(cleaned);
  if (exact.success) return exact.data;

  const primary = cleaned.split('-')[0];
  const byPrefix = AppLocaleSchema.safeParse(primary);
  if (byPrefix.success) return byPrefix.data;

  return DEFAULT_LOCALE;
}

/**
 * Parses an HTTP Accept-Language header in quality-weighted order and returns
 * the first matching supported AppLocale, or null if none match.
 */
export function parseAcceptLanguageHeader(headerValue?: string | null): AppLocale | null {
  if (!headerValue) return null;

  const candidates = headerValue
    .split(',')
    .map((part) => {
      const [rawTag, ...params] = part.trim().split(';');
      let q = 1;
      for (const param of params) {
        const [k, v] = param.trim().split('=');
        if (k === 'q' && v) {
          const parsed = Number(v);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { tag: (rawTag ?? '').trim().toLowerCase(), q };
    })
    .filter((item) => item.tag && item.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const candidate of candidates) {
    const primary = candidate.tag.split('-')[0];
    const parsed = AppLocaleSchema.safeParse(primary);
    if (parsed.success) {
      return parsed.data;
    }
  }

  return null;
}
