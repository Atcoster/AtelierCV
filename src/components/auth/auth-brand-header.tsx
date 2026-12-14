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
    <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-tray)]">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6 h-16">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <AtelierMark size={32} />
          <span className="font-display text-[20px] font-semibold tracking-tight">
            {t('common.brandName')}
          </span>
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LanguageSwitcher compact />
          <ThemeToggle compact />
          <Link
            to={isRegister ? '/login' : '/register'}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tile)] px-3.5 min-h-[44px] sm:min-h-[38px] text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-tray)] whitespace-nowrap"
          >
            {isRegister ? t('auth.signInButton') : t('auth.registerButton')}
          </Link>
        </div>
      </div>
    </header>
  );
}
