import { Link, useNavigate } from 'react-router';
import { FileText } from 'lucide-react';
import type { ApplicationPipelineColumn, CVDocument, JobApplication } from '@/types';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { formatShortDate, resolveApplicationStatusBadge } from './formatters';

interface DashboardRecentPanelProps {
  recentCvs: CVDocument[];
  recentApps: JobApplication[];
  applicationColumns: ApplicationPipelineColumn[];
}

export function DashboardRecentPanel({
  recentCvs,
  recentApps,
  applicationColumns,
}: DashboardRecentPanelProps) {
  const navigate = useNavigate();
  const { locale, t } = useI18n();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <section aria-label={t('dashboard.recentCvsAria')} className="lg:col-span-7 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('dashboard.recentCvsTitle')}
          </h2>
          <Link
            to="/cvs"
            className="text-[12.5px] font-semibold text-[var(--accent-fg)] hover:underline"
          >
            {t('dashboard.viewAllCvs')}
          </Link>
        </div>

        <Card surface="tile" padding="md">
          {recentCvs.length === 0 ? (
            <div className="py-5 text-center space-y-2.5">
              <p className="text-[13px] text-[var(--ink-secondary)]">
                {t('dashboard.recentCvsEmpty')}
              </p>
              <Button variant="outline" size="sm" onClick={() => navigate('/create')}>
                {t('dashboard.quickCreate')}
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {recentCvs.map((cv) => (
                <li key={cv.id} className="py-2.5 first:pt-0 last:pb-0">
                  <Link
                    to={`/editor/${cv.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg px-1 py-1 hover:bg-[var(--bg-tray)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                          {cv.title}
                        </p>
                        <p className="text-[12px] text-[var(--ink-muted)] truncate tabular-nums">
                          {(cv.targetRole || t('dashboard.generalRole'))}
                          {' · '}
                          {t('dashboard.editedDate', {
                            date: formatShortDate(cv.updatedAt || cv.createdAt, locale),
                          })}
                        </p>
                      </div>
                    </div>
                    {typeof cv.atsReport?.score === 'number' && (
                      <Badge tone="accent" className="shrink-0 tabular-nums">
                        {t('cvs.atsScore', {
                          score: Math.round(cv.atsReport.score),
                        })}
                      </Badge>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section aria-label={t('dashboard.recentAppsAria')} className="lg:col-span-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('dashboard.recentAppsTitle')}
          </h2>
          <Link
            to="/applications"
            className="text-[12.5px] font-semibold text-[var(--accent-fg)] hover:underline"
          >
            {t('dashboard.openTracker')}
          </Link>
        </div>

        <Card surface="tile" padding="md">
          {recentApps.length === 0 ? (
            <div className="py-5 text-center space-y-2.5">
              <p className="text-[13px] text-[var(--ink-secondary)]">
                {t('dashboard.noAppsYet')}
              </p>
              <Button variant="outline" size="sm" onClick={() => navigate('/applications')}>
                {t('dashboard.trackApplication')}
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {recentApps.map((app) => {
                const badge = resolveApplicationStatusBadge(app.status, applicationColumns);
                return (
                  <li key={app.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                          {app.roleTitle}
                        </p>
                        <p className="text-[12px] text-[var(--ink-secondary)] truncate">
                          {app.companyName}
                        </p>
                      </div>
                      <Badge tone={badge.tone} className="shrink-0">
                        {badge.labelKey ? t(badge.labelKey) : badge.label}
                      </Badge>
                    </div>
                    <p className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                      {app.appliedAt
                        ? t('dashboard.appliedOnDate', {
                            date: formatShortDate(app.appliedAt, locale),
                          })
                        : t('dashboard.updatedOnDate', {
                            date: formatShortDate(app.updatedAt, locale),
                          })}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
