import { ExternalLink, Trash2 } from 'lucide-react';
import type {
  ApplicationPipelineColumn,
  CoverLetter,
  CVDocument,
  JobAnalysis,
  JobApplication,
} from '@/types';
import { Button, Select } from '@/components/ui';
import { formatShortDate } from '@/components/dashboard/formatters';
import { useI18n } from '@/lib/i18n';
import { LinkedDocsBadges, PriorityBadge } from './applications-shared-parts';
import { buildStageOptionsForStatus } from './column-helpers';
import { isSafeHttpUrl } from './dossier-helpers';

export interface ApplicationsTableRowProps {
  app: JobApplication;
  sortedColumns: ApplicationPipelineColumn[];
  linkedCv?: CVDocument;
  linkedLetter?: CoverLetter;
  linkedAnalysis?: JobAnalysis;
  onOpenDossier: (app: JobApplication) => void;
  onQuickStatusChange: (app: JobApplication, nextStatus: string) => void;
  onRequestDelete: (app: JobApplication) => void;
}

export function ApplicationsTableRow({
  app,
  sortedColumns,
  linkedCv,
  linkedLetter,
  linkedAnalysis,
  onOpenDossier,
  onQuickStatusChange,
  onRequestDelete,
}: ApplicationsTableRowProps) {
  const { locale, t } = useI18n();
  const stageOptions = buildStageOptionsForStatus(app.status, sortedColumns, t);

  return (
    <tr className="hover:bg-[var(--bg-tray)]/55 transition-colors duration-150">
      <td className="px-4 py-3.5 max-w-[260px]">
        <button
          type="button"
          onClick={() => onOpenDossier(app)}
          className="text-left group block w-full"
        >
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-fg)] truncate">
              {app.roleTitle}
            </span>
            <PriorityBadge priority={app.priority} />
          </div>
          <p className="text-[12.5px] text-[var(--ink-secondary)] truncate">
            {app.companyName}
            {app.location ? ` · ${app.location}` : ''}
          </p>
        </button>
      </td>

      <td className="px-4 py-3.5">
        <div className="max-w-[175px]">
          <Select
            aria-label={t('applications.statusForAria', {
              company: app.companyName,
            })}
            value={app.status}
            options={stageOptions}
            onChange={(e) => onQuickStatusChange(app, e.target.value)}
            className="text-[12.5px] font-medium py-1.5"
          />
        </div>
      </td>

      <td className="px-4 py-3.5 tabular-nums text-[var(--ink-secondary)] whitespace-nowrap">
        <div>{formatShortDate(app.appliedAt, locale)}</div>
        {app.followUpAt && (
          <div className="text-[11.5px] text-[var(--semantic-warning)]">
            {t('applications.followUpDateShort', {
              date: formatShortDate(app.followUpAt, locale),
            })}
          </div>
        )}
      </td>

      <td className="px-4 py-3.5 tabular-nums text-[12.5px] text-[var(--ink-secondary)] whitespace-nowrap">
        {app.salaryRange || '—'}
      </td>

      <td className="px-4 py-3.5 max-w-[260px]">
        <LinkedDocsBadges
          app={app}
          linkedCv={linkedCv}
          linkedLetter={linkedLetter}
          linkedAnalysis={linkedAnalysis}
          variant="table"
        />
      </td>

      <td className="px-4 py-3.5 max-w-[240px]">
        {app.nextStep || app.recruiterName ? (
          <div className="space-y-0.5 text-[12.5px]">
            {app.nextStep && (
              <p className="line-clamp-2 text-[var(--ink-primary)]">{app.nextStep}</p>
            )}
            {app.recruiterName && (
              <p className="text-[12px] text-[var(--ink-muted)] truncate">
                {app.recruiterName}
              </p>
            )}
          </div>
        ) : (
          <span className="text-[12px] text-[var(--ink-muted)]">—</span>
        )}
      </td>

      <td className="px-4 py-3.5 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-1.5">
          {app.jobUrl && isSafeHttpUrl(app.jobUrl) && (
            <a
              href={app.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('applications.openJobPostingAria', {
                company: app.companyName,
              })}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
          <Button variant="outline" size="sm" onClick={() => onOpenDossier(app)}>
            {t('applications.viewDossier')}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('applications.deleteCompanyAppAria', {
              company: app.companyName,
            })}
            onClick={() => onRequestDelete(app)}
          >
            <Trash2
              className="h-4 w-4 text-[var(--semantic-danger)]"
              aria-hidden="true"
            />
          </Button>
        </div>
      </td>
    </tr>
  );
}
