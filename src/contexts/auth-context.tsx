import * as React from 'react';
import type { SafeUser } from '@/types';
import { useI18n } from '@/lib/i18n';

const DEFAULT_DOCUMENT_TITLE = 'AtelierCV — Editorial CV Builder & Career Studio';
const RETRY_DELAYS_MS = [300, 600, 1000, 1500] as const;

export type AuthMode = 'local' | 'accounts';

export interface AuthContextValue {
  user: SafeUser | null;
  authMode: AuthMode;
  isDemo: boolean;
  loading: boolean;
  connectionError: boolean;
  refreshUser: () => Promise<SafeUser | null>;
  setUser: (user: SafeUser | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * Provides authenticated studio user state (`SafeUser | null`), active auth mode,
 * loading flag, and session refresh/logout helpers backed by `/api/auth/me` and `/api/auth/logout`.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUserState] = React.useState<SafeUser | null>(null);
  const [authMode, setAuthMode] = React.useState<AuthMode>('accounts');
  const [isDemo, setIsDemo] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [connectionError, setConnectionError] = React.useState(false);
  const requestIdRef = React.useRef(0);

  const setUser = React.useCallback((nextUser: SafeUser | null) => {
    requestIdRef.current += 1;
    setUserState(nextUser);
    setConnectionError(false);
    if (!nextUser) {
      setIsDemo(false);
    }
    setLoading(false);
  }, []);

  const refreshUser = React.useCallback(async (): Promise<SafeUser | null> => {
    const reqId = ++requestIdRef.current;
    setConnectionError(false);
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
      let transientError = false;
      try {
        const res = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (res.status >= 500) {
          transientError = true;
        } else {
          const data = (await res.json().catch(() => ({}))) as {
            user?: SafeUser | null;
            authMode?: string;
            isDemo?: boolean;
          };
          const resolvedAuthMode: AuthMode = data.authMode === 'local' ? 'local' : 'accounts';
          if (reqId !== requestIdRef.current) return null;
          setConnectionError(false);
          if (!res.ok) {
            if (res.status === 401 || data.authMode === 'local' || data.authMode === 'accounts') {
              setAuthMode(resolvedAuthMode);
            }
            setUserState(null);
            setIsDemo(false);
            setLoading(false);
            return null;
          }
          const nextUser = data.user ?? null;
          setAuthMode(resolvedAuthMode);
          setUserState(nextUser);
          setIsDemo(Boolean(nextUser && data.isDemo));
          setLoading(false);
          return nextUser;
        }
      } catch {
        transientError = true;
      }
      if (!transientError || reqId !== requestIdRef.current) return null;
      if (attempt < RETRY_DELAYS_MS.length) {
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
        if (reqId !== requestIdRef.current) return null;
      }
    }
    if (reqId === requestIdRef.current) {
      setConnectionError(true);
      setUserState(null);
      setIsDemo(false);
      setLoading(false);
    }
    return null;
  }, []);

  React.useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = React.useCallback(async () => {
    let resolvedMode: AuthMode = authMode;
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as { authMode?: string };
        if (data.authMode === 'local' || data.authMode === 'accounts') {
          resolvedMode = data.authMode;
          setAuthMode(data.authMode);
        }
      }
    } catch {
      resolvedMode = authMode;
    }

    if (resolvedMode === 'local') {
      await refreshUser();
      return;
    }

    setUser(null);
  }, [authMode, refreshUser, setUser]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      authMode,
      isDemo,
      loading,
      connectionError,
      refreshUser,
      setUser,
      logout,
    }),
    [user, authMode, isDemo, loading, connectionError, refreshUser, setUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Returns the active authentication context (`user`, `authMode`, `isDemo`, `loading`, `refreshUser`, `setUser`, `logout`).
 */
export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (ctx) return ctx;

  return {
    user: null,
    authMode: 'accounts',
    isDemo: false,
    loading: false,
    connectionError: false,
    refreshUser: async () => null,
    setUser: () => {},
    logout: async () => {},
  };
}

/**
 * Synchronizes `document.title` to `<title> | AtelierCV` using either an i18n key or literal text.
 */
export function usePageTitle(titleKeyOrText?: string): void {
  const { t } = useI18n();

  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!titleKeyOrText || !titleKeyOrText.trim()) {
      document.title = DEFAULT_DOCUMENT_TITLE;
      return;
    }
    const translated = t(titleKeyOrText);
    const resolved = translated === titleKeyOrText ? titleKeyOrText : translated;
    document.title = resolved.trim()
      ? `${resolved.trim()} | AtelierCV`
      : DEFAULT_DOCUMENT_TITLE;
  }, [titleKeyOrText, t]);
}
