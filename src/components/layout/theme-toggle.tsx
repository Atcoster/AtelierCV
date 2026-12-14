import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import {
  applyThemeToDom,
  persistThemePreference,
  THEME_UPDATED_EVENT,
  type ThemeUpdateDetail,
} from '@/lib/theme';

export interface ThemeToggleProps {
  className?: string;
  compact?: boolean;
  onThemeChange?: (theme: 'light' | 'dark') => void;
}

export function ThemeToggle({
  className,
  compact = false,
  onThemeChange,
}: ThemeToggleProps) {
  const { t } = useI18n();
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const current = document.documentElement.getAttribute('data-theme');
    setTheme(current === 'dark' ? 'dark' : 'light');

    const handleSync = (event: Event) => {
      const custom = event as CustomEvent<ThemeUpdateDetail>;
      if (custom.detail?.resolved) {
        setTheme(custom.detail.resolved);
      }
    };
    window.addEventListener(THEME_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(THEME_UPDATED_EVENT, handleSync);
  }, []);

  const toggleTheme = () => {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyThemeToDom(next);
    void persistThemePreference(next);
    onThemeChange?.(next);
  };

  const label = theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark');

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)]',
        'bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:bg-[var(--bg-canvas)] hover:text-[var(--ink-primary)]',
        'min-h-[44px] sm:min-h-[36px] transition-colors duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
        compact ? 'min-w-[44px] sm:min-w-[36px] px-2' : 'px-3 text-[13px] font-medium',
        className,
      )}
    >
      {mounted && theme === 'dark' ? (
        <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      {!compact && (
        <span>{mounted && theme === 'dark' ? t('common.themeLight') : t('common.themeDark')}</span>
      )}
    </button>
  );
}
