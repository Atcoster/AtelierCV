import * as React from 'react';
import { useNavigate } from 'react-router';
import { FilePlus2 } from 'lucide-react';
import type { CareerProfile, CustomCVTemplate } from '@/types';
import { ACTIVE_PROFILE_CHANGED_EVENT } from '@/components/layout/profile-switcher';
import { TemplatesGalleryClient } from '@/components/templates';
import { Button, ErrorBanner } from '@/components/ui';
import { usePageTitle } from '@/contexts/auth-context';
import { useI18n } from '@/lib/i18n';
import { LoadingPage } from './loading-page';

interface TemplatesBootstrapData {
  profile: CareerProfile | null;
  favoriteIds: string[];
  customTemplates: CustomCVTemplate[];
  refreshKey: number;
}

/**
 * Templates & 1:1 cloning route (`/templates`), unified under the Home & CVs hub.
 */
export function TemplatesPage() {
  usePageTitle('nav.templates');
  const navigate = useNavigate();
  const { t } = useI18n();

  const [data, setData] = React.useState<TemplatesBootstrapData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadTemplatesData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, favRes, customRes] = await Promise.all([
        fetch('/api/profile', { credentials: 'same-origin' }),
        fetch('/api/templates/favorites', { credentials: 'same-origin' }),
        fetch('/api/templates/custom', { credentials: 'same-origin' }),
      ]);

      if (!profileRes.ok && !favRes.ok && !customRes.ok) {
        throw new Error(t('errors.loadFailed'));
      }

      const profileJson = profileRes.ok
        ? ((await profileRes.json().catch(() => ({}))) as { profile?: CareerProfile | null })
        : {};
      const favJson = favRes.ok
        ? ((await favRes.json().catch(() => ({}))) as { favorites?: string[] })
        : {};
      const customJson = customRes.ok
        ? ((await customRes.json().catch(() => ({}))) as { templates?: CustomCVTemplate[] })
        : {};

      setData((prev) => ({
        profile: profileJson.profile ?? null,
        favoriteIds: Array.isArray(favJson.favorites) ? favJson.favorites : [],
        customTemplates: Array.isArray(customJson.templates) ? customJson.templates : [],
        refreshKey: (prev?.refreshKey ?? 0) + 1,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void loadTemplatesData();
    const onProfileChanged = () => void loadTemplatesData();
    window.addEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onProfileChanged);
    return () => window.removeEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onProfileChanged);
  }, [loadTemplatesData]);

  if (loading) return <LoadingPage />;

  if (error || !data) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <ErrorBanner
          title={t('errors.loadFailed')}
          message={error || t('errors.loadFailed')}
          onRetry={() => void loadTemplatesData()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <h1 className="font-display text-[22px] sm:text-[24px] font-semibold tracking-tight text-[var(--ink-primary)]">
          {t('nav.templates')}
        </h1>
        <Button
          variant="primary"
          size="md"
          className="shrink-0 self-start sm:self-center"
          onClick={() => navigate('/create')}
          leftIcon={<FilePlus2 className="h-4 w-4" aria-hidden="true" />}
        >
          {t('dashboard.quickCreate')}
        </Button>
      </div>

      <TemplatesGalleryClient
        key={data.refreshKey}
        initialProfile={data.profile}
        initialFavoriteIds={data.favoriteIds}
        initialCustomTemplates={data.customTemplates}
        embedded
      />
    </div>
  );
}

export default TemplatesPage;
