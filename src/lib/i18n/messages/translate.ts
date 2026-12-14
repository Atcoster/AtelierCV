import type { Messages } from './en';

function resolvePath(dict: unknown, parts: string[]): string | undefined {
  let current: unknown = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Resolves a dot-delimited translation key (e.g. `nav.dashboard`) and interpolates
 * `{var}` placeholders using the supplied params object.
 */
export function translateWithFallback(
  messages: Messages,
  fallbackMessages: Messages,
  key: string,
  params?: Record<string, string | number>,
): string {
  const parts = key.split('.');
  let text = resolvePath(messages, parts);

  if (text === undefined && messages !== fallbackMessages) {
    text = resolvePath(fallbackMessages, parts);
  }

  if (text === undefined) {
    return key;
  }

  if (!params) return text;

  return text.replace(/\{(\w+)\}/g, (match, token: string) => {
    if (Object.prototype.hasOwnProperty.call(params, token)) {
      return String(params[token]);
    }
    return match;
  });
}
