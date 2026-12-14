import { Link } from 'react-router';
import { useI18n } from '@/lib/i18n';
import { TEMPLATES } from '@/lib/templates';
import { DemoEntryButton } from '@/components/dashboard/demo-entry-button';

interface LandingHeroCopyProps {
  isLocalMode: boolean;
}

export function LandingHeroCopy({ isLocalMode }: LandingHeroCopyProps) {
  const { t } = useI18n();

  return (
    <div className="lg:col-span-6 space-y-6">
      <h1 className="font-display text-[36px] sm:text-[46px] font-semibold leading-[1.08] tracking-tight text-[var(--ink-primary)]">
        {t('landing.heroTitle')}
      </h1>

      <p className="max-w-xl text-[16px] leading-relaxed text-[var(--ink-secondary)]">
        {t('landing.heroSubtitle')}
      </p>

      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
        <DemoEntryButton
          label={isLocalMode ? t('common.openLocalStudio') : t('landing.ctaPrimary')}
        />
        {!isLocalMode && (
          <Link
            to="/register"
            className="inline-flex items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-tile)] px-5 min-h-[48px] text-[15px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-tray)] transition-colors duration-150"
          >
            {t('landing.ctaSecondary')}
          </Link>
        )}
      </div>

      {isLocalMode ? (
        <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
          {t('nav.localStudioDesc')}
        </p>
      ) : (
        <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
          {t('landing.alreadyWorkspace')}{' '}
          <Link
            to="/login"
            className="font-semibold text-[var(--accent-fg)] underline underline-offset-4 hover:opacity-80"
          >
            {t('landing.signInWithEmail')}
          </Link>{' '}
          {t('landing.orExploreDemo')}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-hairline)] pt-4 text-[13px] text-[var(--ink-secondary)]">
        <span>
          <strong className="font-mono-tabular font-semibold text-[var(--ink-primary)]">
            {TEMPLATES.length}
          </strong>{' '}
          {t('landing.statTemplates')}
        </span>
        <span className="text-[var(--border-strong)]" aria-hidden="true">/</span>
        <span>
          <strong className="font-mono-tabular font-semibold text-[var(--ink-primary)]">15</strong>{' '}
          {t('landing.statSections')}
        </span>
        <span className="text-[var(--border-strong)]" aria-hidden="true">/</span>
        <span>
          <strong className="font-mono-tabular font-semibold text-[var(--ink-primary)]">5</strong>{' '}
          {t('landing.statFormats')}
        </span>
      </div>
    </div>
  );
}
