import { getRequestCookie, getRequestHeaders } from '@/server/request-context';
import {
  AppLocaleSchema,
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  parseAcceptLanguageHeader,
  type AppLocale,
} from './locales';

/**
 * Server-only helper resolving the active UI locale for the current request:
 * 1) `atelier_locale` cookie
 * 2) `Accept-Language` request header
 * 3) Default `'en'`
 */
export async function getServerLocale(): Promise<AppLocale> {
  const rawCookie = getRequestCookie(LOCALE_COOKIE_NAME);
  if (rawCookie) {
    const parsed = AppLocaleSchema.safeParse(rawCookie.trim().toLowerCase());
    if (parsed.success) {
      return parsed.data;
    }
  }

  const reqHeaders = getRequestHeaders();
  const acceptLanguage = reqHeaders?.get('accept-language') ?? null;
  const matched = parseAcceptLanguageHeader(acceptLanguage);
  if (matched) {
    return matched;
  }

  return DEFAULT_LOCALE;
}
