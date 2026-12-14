import * as React from 'react';
import { useNavigate } from 'react-router';
import { FilePlus2, UserCheck } from 'lucide-react';
import { Button, ErrorBanner, Skeleton } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  DashboardActivityChart,
  DashboardAtsChart,
  DashboardKpiStrip,
  DashboardPipelineChart,
  DashboardProfileRadar,
} from './dashboard-charts';
import {
  buildAtsScoreSeries,
  buildPipelineSeries,
  buildWeeklyActivitySeries,
} from './dashboard-metrics';
import { DashboardRecentPanel } from './dashboard-recent-panel';
import { FirstRunPanel } from './first-run-panel';
import { resolveStudioGreetingName } from './greeting-helpers';
import { useDashboardData } from './use-dashboard-data';

interface DashboardClientProps {
  userName: string;
  isDemo?: boolean;
}

export function DashboardClient({ userName, isDemo = false }: DashboardClientProps) {
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const {
    cvs,
    applications,
    applicationColumns,
    coverLetters,
    coverLettersCount,
    profile,
    profileCompleteness,
    activeProfileName,
    latestCvName,
    activeApplicationsCount,
    interviewingCount,
    offerCount,
    loading,
    loadError,
    loadDashboard,
  } = useDashboardData();

  const pipelineSeries = React.useMemo(
    () => buildPipelineSeries(applications, applicationColumns),
    [applications, applicationColumns],
  );
  const atsSeries = React.useMemo(() => buildAtsScoreSeries(cvs), [cvs]);
  const weeklyActivity = React.useMemo(
    () => buildWeeklyActivitySeries(cvs, applications, undefined, coverLetters, locale),
    [cvs, applications, coverLetters, locale],
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-9 w-40" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" rounded="lg" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Skeleton className="h-64 w-full lg:col-span-7" rounded="lg" />
          <Skeleton className="h-64 w-full lg:col-span-5" rounded="lg" />
          <Skeleton className="h-60 w-full lg:col-span-6" rounded="lg" />
          <Skeleton className="h-60 w-full lg:col-span-6" rounded="lg" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <ErrorBanner
        title={t('dashboard.loadErrorTitle')}
        message={loadError}
        onRetry={() => void loadDashboard()}
        retryLabel={t('common.retry')}
      />
    );
  }

  const greetingName = resolveStudioGreetingName({
    activeProfileName,
    latestCvName,
    accountName: userName,
    localBadgeLabel: t('nav.localStudioBadge'),
    isDemo,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div className="min-w-0">
          <h1 className="font-display text-[22px] sm:text-[24px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {greetingName
              ? t('dashboard.welcome', { name: greetingName })
              : t('dashboard.welcomeGuest')}
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)] truncate">
            {t('dashboard.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
          <Button
            variant="outline"
            size="md"
            onClick={() => navigate('/profile')}
            leftIcon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          >
            {t('dashboard.quickProfile')}
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate('/create')}
            leftIcon={<FilePlus2 className="h-4 w-4" aria-hidden="true" />}
          >
            {t('dashboard.quickCreate')}
          </Button>
        </div>
      </div>

      <DashboardKpiStrip
        profile={profile}
        profileCompleteness={profileCompleteness}
        cvsCount={cvs.length}
        averageAtsScore={atsSeries.averageScore}
        activeApplicationsCount={activeApplicationsCount}
        interviewingCount={interviewingCount}
        offerCount={offerCount}
        coverLettersCount={coverLettersCount}
      />

      {cvs.length === 0 && applications.length === 0 && (
        <FirstRunPanel hasSavedProfile={profileCompleteness > 0} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="min-w-0 lg:col-span-7 flex flex-col [&>*]:flex-1">
          <DashboardActivityChart weeks={weeklyActivity.weeks} />
        </div>
        <div className="min-w-0 lg:col-span-5 flex flex-col [&>*]:flex-1">
          <DashboardAtsChart
            items={atsSeries.items}
            averageScore={atsSeries.averageScore}
            cvs={cvs}
          />
        </div>
        <div className="min-w-0 lg:col-span-6 flex flex-col [&>*]:flex-1">
          <DashboardPipelineChart
            series={pipelineSeries}
            totalCount={applications.length}
          />
        </div>
        <div className="min-w-0 lg:col-span-6 flex flex-col [&>*]:flex-1">
          <DashboardProfileRadar
            profile={profile}
            profileCompleteness={profileCompleteness}
          />
        </div>
      </div>

      <DashboardRecentPanel
        recentCvs={cvs.slice(0, 4)}
        recentApps={applications.slice(0, 5)}
        applicationColumns={applicationColumns}
      />
    </div>
  );
}
