import type { ThemePreference } from '@/types';

export const THEME_UPDATED_EVENT = 'atelier:theme-updated';

export interface ThemeUpdateDetail {
  preference: ThemePreference;
  resolved: 'light' | 'dark';
}

export function resolveThemeToDom(theme: ThemePreference): 'light' | 'dark' {
  if (theme === 'dark') return 'dark';
  if (theme === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function readExplicitStoredTheme(): 'light' | 'dark' | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem('atelier-theme');
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore storage access errors in restricted modes
  }
  return null;
}

export function readStoredThemePreference(): ThemePreference {
  const explicit = readExplicitStoredTheme();
  if (explicit) return explicit;
  if (typeof document !== 'undefined') {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  return 'light';
}

export function applyThemeToDom(
  theme: ThemePreference,
  options?: { broadcast?: boolean },
): 'light' | 'dark' {
  const resolved = resolveThemeToDom(theme);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', resolved);
  }
  if (typeof window !== 'undefined') {
    try {
      if (theme === 'light' || theme === 'dark') {
        localStorage.setItem('atelier-theme', theme);
      } else {
        localStorage.removeItem('atelier-theme');
      }
    } catch {
      // Ignore storage access errors
    }
    if (options?.broadcast !== false) {
      window.dispatchEvent(
        new CustomEvent<ThemeUpdateDetail>(THEME_UPDATED_EVENT, {
          detail: { preference: theme, resolved },
        }),
      );
    }
  }
  return resolved;
}

export async function persistThemePreference(theme: ThemePreference): Promise<void> {
  if (typeof fetch !== 'function') return;
  try {
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme }),
    });
  } catch {
    // Best-effort DB sync; ignored when logged out or offline
  }
}
