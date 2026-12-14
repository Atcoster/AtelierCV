import * as React from 'react';
import { Link, useNavigate } from 'react-router';
import { Briefcase, ChevronRight, FileDown, Mail, Pencil, Sparkles } from 'lucide-react';
import type { ApplicationPipelineColumn, CVDocument, JobApplication } from '@/types';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { Badge, Button, Card, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { formatShortDate, resolveApplicationStatusBadge, triggerExportDownload } from './formatters';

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
  const { pushToast } = useToast();
  const [exportingId, setExportingId] = React.useState<string | null>(null);

  const handleQuickPdf = async (cv: CVDocument) => {
    if (exportingId) return;
    setExportingId(cv.id);
    try {
      const safeTitle = cv.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'cv';
      await triggerExportDownload(`/api/cvs/${cv.id}/export?format=pdf`, `${safeTitle}.pdf`, { method: 'POST' });
      pushToast({ title: t('cvs.formatExportedTitle', { format: 'PDF' }), description: t('cvs.formatExportedDesc', { title: cv.title }), tone: 'success' });
    } catch (err) {
      pushToast({ title: t('cvs.exportFailedTitle'), description: err instanceof Error ? err.message : t('cvs.exportFormatFallback', { format: 'PDF' }), tone: 'error' });
    } finally {
      setExportingId(null);
    }
  };

  const nextSteps = [
    { to: '/applications', icon: Briefcase, label: t('dashboard.trackApplication'), color: 'text-[var(--semantic-info)]' },
    { to: '/cover-letters', icon: Mail, label: t('dashboard.nextStepCoverLetter'), color: 'text-[var(--semantic-warning)]' },
    { to: '/tools', icon: Sparkles, label: t('dashboard.nextStepTools'), color: 'text-[var(--accent-fg)]' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      <section aria-label={t('dashboard.recentCvsAria')} className="lg:col-span-7 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">{t('dashboard.recentCvsTitle')}</h2>
          <Link to="/cvs" className="text-[12.5px] font-semibold text-[var(--accent-fg)] hover:underline">{t('dashboard.viewAllCvs')}</Link>
        </div>

        <Card surface="tile" padding="md" className="flex-1">
          {recentCvs.length === 0 ? (
            <div className="py-6 text-center space-y-2.5">
              <p className="text-[13px] text-[var(--ink-secondary)]">{t('dashboard.recentCvsEmpty')}</p>
              <Button variant="outline" size="sm" onClick={() => navigate('/create')}>{t('dashboard.quickCreate')}</Button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {recentCvs.map((cv) => (
                <li key={cv.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                    <Link to={`/editor/${cv.id}`} className="group flex min-w-0 flex-1 items-center gap-3.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
                      <div inert className="atelier-paper-elevation h-[86px] w-[62px] shrink-0 overflow-hidden rounded bg-white pointer-events-none select-none">
                        <CVDocumentRenderer profile={cv.profileSnapshot} design={cv.designConfig} scale={0.078} asPreview clipToSinglePage />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[14px] font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-fg)] truncate">{cv.title}</p>
                        <p className="text-[12px] text-[var(--ink-secondary)] truncate">
                          {cv.targetRole || t('dashboard.generalRole')}
                          {cv.targetCompany ? ` · ${cv.targetCompany}` : ''}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                            {t('dashboard.editedDate', { date: formatShortDate(cv.updatedAt || cv.createdAt, locale) })}
                          </span>
                          {typeof cv.atsReport?.score === 'number' && (
                            <Badge tone={cv.atsReport.score >= 85 ? 'success' : 'accent'} className="tabular-nums">
                              {t('cvs.atsScore', { score: Math.round(cv.atsReport.score) })}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </Link>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button variant="outline" size="sm" onClick={() => navigate(`/editor/${cv.id}`)} leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}>
                        {t('dashboard.quickEdit')}
                      </Button>
                      <Button variant="ghost" size="sm" loading={exportingId === cv.id} onClick={() => void handleQuickPdf(cv)} leftIcon={<FileDown className="h-3.5 w-3.5" aria-hidden="true" />}>
                        {t('dashboard.quickPdf')}
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section aria-label={t('dashboard.recentAppsAria')} className="lg:col-span-5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {recentApps.length > 0 ? t('dashboard.recentAppsTitle') : t('dashboard.nextStepsTitle')}
          </h2>
          <Link to="/applications" className="text-[12.5px] font-semibold text-[var(--accent-fg)] hover:underline">{t('dashboard.openTracker')}</Link>
        </div>

        <Card surface="tile" padding="md" className="flex-1 flex flex-col justify-center">
          {recentApps.length === 0 ? (
            <ul className="space-y-2">
              {nextSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <li key={step.to}>
                    <Link
                      to={step.to}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-2.5 text-[13px] font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon className={`h-4 w-4 shrink-0 ${step.color}`} aria-hidden="true" />
                        <span className="truncate">{step.label}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {recentApps.map((app) => {
                const badge = resolveApplicationStatusBadge(app.status, applicationColumns);
                return (
                  <li key={app.id} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">{app.roleTitle}</p>
                        <p className="text-[12px] text-[var(--ink-secondary)] truncate">{app.companyName}</p>
                      </div>
                      <Badge tone={badge.tone} className="shrink-0">
                        {badge.labelKey ? t(badge.labelKey) : badge.label}
                      </Badge>
                    </div>
                    <p className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                      {app.appliedAt
                        ? t('dashboard.appliedOnDate', { date: formatShortDate(app.appliedAt, locale) })
                        : t('dashboard.updatedOnDate', { date: formatShortDate(app.updatedAt, locale) })}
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
