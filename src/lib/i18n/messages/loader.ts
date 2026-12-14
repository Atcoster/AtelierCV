import type { AppLocale } from '../locales';
import { en, type Messages } from './en';
import { translateWithFallback } from './translate';

export type { Messages } from './en';

const loadedMessages = new Map<AppLocale, Messages>([['en', en]]);
const pendingLoads = new Map<AppLocale, Promise<Messages>>();

/** Registers a synchronously loaded locale dictionary (used by server/test entry points). */
export function registerLocaleMessages(locale: AppLocale, dict: Messages): void {
  loadedMessages.set(locale, dict);
}

/** Returns already-loaded messages for `locale`, falling back to English while loading. */
export function getCachedMessages(locale: AppLocale): Messages {
  return loadedMessages.get(locale) ?? en;
}

/** Dynamically imports non-English locale dictionaries on demand and caches them. */
export async function loadMessagesForLocale(locale: AppLocale): Promise<Messages> {
  const cached = loadedMessages.get(locale);
  if (cached) return cached;

  const inflight = pendingLoads.get(locale);
  if (inflight) return inflight;

  const loaderPromise = (async (): Promise<Messages> => {
    let dict: Messages = en;
    if (locale === 'es') {
      dict = (await import('./es')).es;
    } else if (locale === 'nl') {
      dict = (await import('./nl')).nl;
    } else if (locale === 'de') {
      dict = (await import('./de')).de;
    } else if (locale === 'fr') {
      dict = (await import('./fr')).fr;
    }
    loadedMessages.set(locale, dict);
    return dict;
  })().finally(() => {
    pendingLoads.delete(locale);
  });

  pendingLoads.set(locale, loaderPromise);
  return loaderPromise;
}

/** Translates a key using the active message dictionary with synchronous English fallback. */
export function translateClientMessage(
  messages: Messages,
  key: string,
  params?: Record<string, string | number>,
): string {
  return translateWithFallback(messages, en, key, params);
}
