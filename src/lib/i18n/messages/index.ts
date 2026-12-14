import type { AppLocale } from '../locales';
import { de } from './de';
import { en, type Messages } from './en';
import { es } from './es';
import { fr } from './fr';
import { nl } from './nl';
import { registerLocaleMessages } from './loader';
import { translateWithFallback } from './translate';

export type { Messages } from './en';

const MESSAGE_MAP: Record<AppLocale, Messages> = {
  en,
  es,
  nl,
  de,
  fr,
};

for (const [loc, dict] of Object.entries(MESSAGE_MAP)) {
  registerLocaleMessages(loc as AppLocale, dict);
}

/**
 * Returns the complete typed message catalog for a supported locale (server/sync consumers).
 */
export function getMessages(locale: AppLocale = 'en'): Messages {
  return MESSAGE_MAP[locale] ?? MESSAGE_MAP.en;
}

/**
 * Resolves a dot-delimited translation key (e.g. `nav.dashboard`) and interpolates
 * `{var}` placeholders using the supplied params object.
 */
export function translateMessage(
  messages: Messages,
  key: string,
  params?: Record<string, string | number>,
): string {
  return translateWithFallback(messages, en, key, params);
}
