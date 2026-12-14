import { Link } from 'react-router';
import { useI18n } from '@/lib/i18n';
import { AtelierMark } from '@/components/ui';
import { LanguageSwitcher, ThemeToggle } from '@/components/layout';

interface LandingHeaderProps {
  isLocalMode: boolean;
}

export function LandingHeader({ isLocalMode }: LandingHeaderProps) {
  const { t } = useI18n();

  return (
    <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-tray)]/90 backdrop-blur-sm sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8 h-16">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg min-w-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <AtelierMark size={32} />
          <div className="min-w-0">
            <span className="hidden min-[360px]:block truncate font-display text-[18px] sm:text-[20px] font-semibold leading-none tracking-tight">
              {t('common.brandName')}
            </span>
            <span className="mt-0.5 hidden sm:block text-[12px] font-medium text-[var(--ink-muted)] truncate">
              {t('common.studioSubtitle')}
            </span>
          </div>
        </Link>

        <nav aria-label={t('landing.actionsNavAria')} className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <LanguageSwitcher compact />
          <ThemeToggle compact />
          {isLocalMode ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-2.5 sm:px-4 min-h-[44px] sm:min-h-[38px] text-[12.5px] sm:text-[13.5px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              {t('common.openLocalStudio')}
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tile)] px-2.5 sm:px-3.5 min-h-[44px] sm:min-h-[38px] text-[12.5px] sm:text-[13.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-tray)] transition-colors duration-150 whitespace-nowrap"
              >
                {t('landing.ctaSignIn')}
              </Link>
              <Link
                to="/register"
                className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 min-h-[38px] text-[13.5px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors duration-150 whitespace-nowrap"
              >
                {t('landing.ctaSecondary')}
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
