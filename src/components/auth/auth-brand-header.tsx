import { Link } from 'react-router';
import { AtelierMark } from '@/components/ui';
import { LanguageSwitcher, ThemeToggle } from '@/components/layout';
import { useI18n } from '@/lib/i18n';

interface AuthBrandHeaderProps {
  isRegister: boolean;
}

export function AuthBrandHeader({ isRegister }: AuthBrandHeaderProps) {
  const { t } = useI18n();

  return (
    <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-tray)] pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 sm:px-6 h-16">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <AtelierMark size={30} />
          <span className="hidden min-[380px]:inline truncate font-display text-[19px] sm:text-[20px] font-semibold tracking-tight">
            {t('common.brandName')}
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageSwitcher compact />
          <ThemeToggle compact />
          <Link
            to={isRegister ? '/login' : '/register'}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tile)] px-2.5 sm:px-3.5 min-h-[44px] sm:min-h-[38px] text-[12.5px] sm:text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-tray)] whitespace-nowrap"
          >
            {isRegister ? t('auth.signInButton') : t('auth.registerButton')}
          </Link>
        </div>
      </div>
    </header>
  );
}
