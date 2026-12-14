import { Link } from 'react-router';
import { ArrowLeft, FileQuestion, Home } from 'lucide-react';
import { usePageTitle } from '@/contexts/auth-context';
import { useI18n } from '@/lib/i18n';
import { Card } from '@/components/ui/card';

/**
 * Editorial 404 fallback page for unknown routes or missing documents.
 */
export function NotFoundPage() {
  const { t } = useI18n();
  usePageTitle('errors.notFoundTitle');

  return (
    <main
      id="atelier-main"
      className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-primary)] p-4 sm:p-6"
    >
      <Card
        surface="elevated"
        padding="lg"
        className="w-full max-w-md space-y-5 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-tray)] text-[var(--accent-fg)]">
          <FileQuestion className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="font-mono-tabular text-[12px] font-medium uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            {t('errors.notFoundCode')}
          </p>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {t('errors.notFoundTitle')}
          </h1>
          <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">
            {t('errors.notFoundBody')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] border border-[var(--accent)] px-4 min-h-[44px] sm:min-h-[40px] text-[14px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors duration-150"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('errors.goToDashboard')}</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tile)] px-4 min-h-[44px] sm:min-h-[40px] text-[14px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-tray)] transition-colors duration-150"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{t('errors.home')}</span>
          </Link>
        </div>
      </Card>
    </main>
  );
}
