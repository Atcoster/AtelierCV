import type {
  ApplicationPipelineColumn,
  CoverLetter,
  CVDocument,
  JobAnalysis,
  JobApplication,
} from '@/types';
import { useI18n } from '@/lib/i18n';
import { ApplicationsTableRow } from './applications-table-row';

export interface ApplicationsTableProps {
  filteredApplications: JobApplication[];
  sortedColumns: ApplicationPipelineColumn[];
  cvMap: Map<string, CVDocument>;
  letterMap: Map<string, CoverLetter>;
  analysisMap: Map<string, JobAnalysis>;
  onOpenDossier: (app: JobApplication) => void;
  onQuickStatusChange: (app: JobApplication, nextStatus: string) => void;
  onRequestDelete: (app: JobApplication) => void;
}

export function ApplicationsDesktopTable({
  filteredApplications,
  sortedColumns,
  cvMap,
  letterMap,
  analysisMap,
  onOpenDossier,
  onQuickStatusChange,
  onRequestDelete,
}: ApplicationsTableProps) {
  const { t } = useI18n();

  return (
    <div className="hidden xl:block overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)]">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-tray)] text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[var(--ink-muted)]">
            <th className="px-4 py-3">{t('applications.colCompanyRole')}</th>
            <th className="px-4 py-3">{t('applications.stageColumnLabel')}</th>
            <th className="px-4 py-3">{t('applications.appliedDateCol')}</th>
            <th className="px-4 py-3">{t('applications.colCompensation')}</th>
            <th className="px-4 py-3">{t('applications.colLinkedDocs')}</th>
            <th className="px-4 py-3">{t('applications.colNextStep')}</th>
            <th className="px-4 py-3 text-right">{t('applications.colActions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px]">
          {filteredApplications.map((app) => (
            <ApplicationsTableRow
              key={app.id}
              app={app}
              sortedColumns={sortedColumns}
              linkedCv={app.cvId ? cvMap.get(app.cvId) : undefined}
              linkedLetter={
                app.coverLetterId ? letterMap.get(app.coverLetterId) : undefined
              }
              linkedAnalysis={
                app.jobAnalysisId ? analysisMap.get(app.jobAnalysisId) : undefined
              }
              onOpenDossier={onOpenDossier}
              onQuickStatusChange={onQuickStatusChange}
              onRequestDelete={onRequestDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
