import * as React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/contexts/auth-context';
import { ErrorBanner } from '@/components/ui';
import { StudioShell } from '@/components/dashboard/studio-shell';
import { useI18n } from '@/lib/i18n';
import { LoadingPage } from './loading-page';

/**
 * Protected studio layout route guarding all authenticated `/dashboard`, `/editor`,
 * `/profile`, `/cover-letters`, `/templates`, `/applications`, `/tools`, and `/settings` views.
 */
export function StudioLayoutPage() {
  const location = useLocation();
  const { user, authMode, loading, connectionError, refreshUser } = useAuth();
  const { t } = useI18n();
  const localRetryRef = React.useRef(false);
  const [localFailed, setLocalFailed] = React.useState(false);

  React.useEffect(() => {
    if (!loading && !connectionError && !user && authMode === 'local') {
      if (!localRetryRef.current) {
        localRetryRef.current = true;
        void refreshUser().then(() => {
          setLocalFailed(true);
        });
      }
      return;
    }
    if (user) {
      localRetryRef.current = false;
      setLocalFailed(false);
    }
  }, [loading, connectionError, user, authMode, refreshUser]);

  if (loading) {
    return <LoadingPage />;
  }

  if (connectionError || (!user && authMode === 'local' && localFailed)) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] p-6">
        <div className="w-full max-w-md">
          <ErrorBanner
            title={t('errors.loadFailed')}
            message={t('errors.network')}
            onRetry={() => {
              localRetryRef.current = false;
              setLocalFailed(false);
              void refreshUser();
            }}
            retryLabel={t('common.retry')}
          />
        </div>
      </main>
    );
  }

  if (!user && authMode === 'accounts') {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to="/login" replace state={{ from: returnTo }} />;
  }

  if (!user) {
    return <LoadingPage />;
  }

  return (
    <StudioShell user={user}>
      <Outlet />
    </StudioShell>
  );
}

export default StudioLayoutPage;
