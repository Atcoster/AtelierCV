import { Badge, Button, Card, Select } from '@/components/ui';
import { formatShortDate } from '@/components/dashboard/formatters';
import { useI18n } from '@/lib/i18n';
import type { ApplicationsTableProps } from './applications-desktop-table';
import { LinkedDocsBadges, PriorityBadge } from './applications-shared-parts';
import {
  buildStageOptionsForStatus,
  getStatusDisplayLabel,
  getStatusTone,
} from './column-helpers';

export function ApplicationsMobileList({
  filteredApplications,
  sortedColumns,
  cvMap,
  letterMap,
  analysisMap,
  onOpenDossier,
  onQuickStatusChange,
  onRequestDelete,
}: ApplicationsTableProps) {
  const { locale, t } = useI18n();

  return (
    <div className="xl:hidden space-y-3">
      {filteredApplications.map((app) => {
        const linkedCv = app.cvId ? cvMap.get(app.cvId) : undefined;
        const linkedLetter = app.coverLetterId
          ? letterMap.get(app.coverLetterId)
          : undefined;
        const linkedAnalysis = app.jobAnalysisId
          ? analysisMap.get(app.jobAnalysisId)
          : undefined;
        const stageOptions = buildStageOptionsForStatus(app.status, sortedColumns, t);

        return (
          <Card key={app.id} surface="tile" padding="md" className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onOpenDossier(app)}
                className="min-w-0 text-left flex-1"
              >
                <p className="text-[12.5px] text-[var(--ink-muted)] truncate">
                  {app.companyName}
                </p>
                <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                  {app.roleTitle}
                </h3>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <PriorityBadge priority={app.priority} />
                <Badge tone={getStatusTone(app.status, sortedColumns)}>
                  {getStatusDisplayLabel(app.status, sortedColumns, t)}
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-[var(--ink-secondary)]">
              {app.location && <span>{app.location}</span>}
              {app.salaryRange && (
                <span className="tabular-nums">{app.salaryRange}</span>
              )}
              {app.appliedAt && (
                <span className="tabular-nums">
                  {t('applications.appliedOnDate', {
                    date: formatShortDate(app.appliedAt, locale),
                  })}
                </span>
              )}
            </div>

            <LinkedDocsBadges
              app={app}
              linkedCv={linkedCv}
              linkedLetter={linkedLetter}
              linkedAnalysis={linkedAnalysis}
              variant="mobile"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
              <div className="min-w-0 flex-1 max-w-[200px]">
                <Select
                  aria-label={t('applications.statusForAria', {
                    company: app.companyName,
                  })}
                  value={app.status}
                  options={stageOptions}
                  onChange={(e) => onQuickStatusChange(app, e.target.value)}
                  className="bg-[var(--bg-tray)] text-[16px] sm:text-[13px] font-medium"
                />
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenDossier(app)}
                >
                  {t('applications.viewDossier')}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onRequestDelete(app)}
                >
                  {t('common.delete')}
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
