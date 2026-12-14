import * as React from 'react';
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  normalizeLocale,
  type AppLocale,
} from './locales';
import {
  getCachedMessages,
  loadMessagesForLocale,
  translateClientMessage,
  type Messages,
} from './messages/loader';

export interface I18nContextValue {
  locale: AppLocale;
  messages: Messages;
  t: (key: string, params?: Record<string, string | number>) => string;
  setLocale: (next: AppLocale) => Promise<void>;
  isUpdating: boolean;
}

const I18nContext = React.createContext<I18nContextValue | null>(null);

export interface I18nProviderProps {
  initialLocale?: AppLocale;
  children: React.ReactNode;
}

function readLocaleCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const prefix = `${LOCALE_COOKIE_NAME}=`;
  for (const part of document.cookie.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      const raw = trimmed.slice(prefix.length);
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
  }
  return null;
}

function resolveInitialLocale(initialLocale?: AppLocale): AppLocale {
  if (initialLocale !== undefined) {
    return normalizeLocale(initialLocale);
  }
  const cookieLocale = readLocaleCookie();
  if (cookieLocale) {
    return normalizeLocale(cookieLocale);
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (stored) {
        return normalizeLocale(stored);
      }
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return normalizeLocale(navigator.language);
  }
  return DEFAULT_LOCALE;
}

export function I18nProvider({
  initialLocale,
  children,
}: I18nProviderProps) {
  const [locale, setLocaleState] = React.useState<AppLocale>(() =>
    resolveInitialLocale(initialLocale),
  );
  const [messages, setMessages] = React.useState<Messages>(() =>
    getCachedMessages(resolveInitialLocale(initialLocale)),
  );
  const [isUpdating, setIsUpdating] = React.useState(false);

  React.useEffect(() => {
    if (initialLocale !== undefined) {
      setLocaleState(normalizeLocale(initialLocale));
    }
  }, [initialLocale]);

  React.useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    const cached = getCachedMessages(locale);
    setMessages(cached);
    if (locale === 'en') return;

    let cancelled = false;
    void loadMessagesForLocale(locale).then((loaded) => {
      if (!cancelled) {
        setMessages(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const setLocale = React.useCallback(async (next: AppLocale) => {
    const normalized = normalizeLocale(next);
    setLocaleState(normalized);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = normalized;
    }
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }

    setIsUpdating(true);
    try {
      const [loaded] = await Promise.all([
        loadMessagesForLocale(normalized),
        fetch('/api/locale', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ locale: normalized }),
        }).catch(() => null),
      ]);
      setMessages(loaded);
    } finally {
      setIsUpdating(false);
    }
  }, []);

  const t = React.useCallback(
    (key: string, params?: Record<string, string | number>) =>
      translateClientMessage(messages, key, params),
    [messages],
  );

  const value = React.useMemo<I18nContextValue>(
    () => ({
      locale,
      messages,
      t,
      setLocale,
      isUpdating,
    }),
    [locale, messages, t, setLocale, isUpdating],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/**
 * Returns the active i18n context (`locale`, `messages`, `t`, `setLocale`, `isUpdating`).
 */
export function useI18n(): I18nContextValue {
  const ctx = React.useContext(I18nContext);
  if (ctx) return ctx;

  const fallbackMessages = getCachedMessages(DEFAULT_LOCALE);
  return {
    locale: DEFAULT_LOCALE,
    messages: fallbackMessages,
    t: (key, params) => translateClientMessage(fallbackMessages, key, params),
    setLocale: async () => {},
    isUpdating: false,
  };
}
