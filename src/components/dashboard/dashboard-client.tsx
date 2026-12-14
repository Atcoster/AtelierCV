import * as React from 'react';
import { Link, useNavigate } from 'react-router';
import { Briefcase, FilePlus2, FileText, Mail } from 'lucide-react';
import { Button, ErrorBanner, Skeleton } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  DashboardActivityChart,
  DashboardAtsChart,
  DashboardPipelineChart,
  ProfileReadinessRing,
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
  const { t } = useI18n();
  const {
    cvs,
    applications,
    applicationColumns,
    coverLettersCount,
    profileCompleteness,
    activeProfileName,
    latestCvName,
    activeApplicationsCount,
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
    () => buildWeeklyActivitySeries(cvs, applications),
    [cvs, applications],
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-9 w-40" />
        </div>
        <Skeleton className="h-16 w-full" rounded="lg" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52 w-full" rounded="lg" />
          ))}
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

  const statLinks = [
    { to: '/cvs', icon: FileText, label: t('dashboard.totalCvs'), value: cvs.length },
    { to: '/applications', icon: Briefcase, label: t('dashboard.statApplications'), value: activeApplicationsCount },
    { to: '/cover-letters', icon: Mail, label: t('dashboard.statCoverLetters'), value: coverLettersCount },
  ];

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

      <section
        aria-label={t('dashboard.metricsAria')}
        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-4 py-3 flex flex-wrap items-center justify-between gap-4"
      >
        <Link
          to="/profile"
          className="flex items-center gap-3 rounded-lg pr-2 py-0.5 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <ProfileReadinessRing pct={profileCompleteness} />
          <div>
            <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
              {t('dashboard.statProfile')}
            </p>
            <p className="text-[12px] text-[var(--ink-secondary)]">
              {t('dashboard.quickProfile')}
            </p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {statLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-1.5 min-h-[40px] sm:min-h-[34px] text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <Icon className="h-3.5 w-3.5 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                  {item.value}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {cvs.length === 0 && applications.length === 0 && (
        <FirstRunPanel hasSavedProfile={profileCompleteness > 0} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <DashboardPipelineChart series={pipelineSeries} totalCount={applications.length} />
        <DashboardAtsChart items={atsSeries.items} averageScore={atsSeries.averageScore} />
        <DashboardActivityChart
          weeks={weeklyActivity.weeks}
          totalActions={weeklyActivity.totalRecentActions}
        />
      </div>

      <DashboardRecentPanel
        recentCvs={cvs.slice(0, 4)}
        recentApps={applications.slice(0, 5)}
        applicationColumns={applicationColumns}
      />
    </div>
  );
}
