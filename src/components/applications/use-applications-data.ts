import * as React from 'react';
import {
  DEFAULT_APPLICATION_COLUMNS,
  type ApplicationPipelineColumn,
  type CoverLetter,
  type CVDocument,
  type JobAnalysis,
  type JobApplication,
} from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  computeApplicationKpis,
  fetchApplicationsWorkspace,
  filterApplicationsList,
  patchApplicationStatusRequest,
} from './applications-api';
import { getStatusDisplayLabel } from './column-helpers';

export function useApplicationsData() {
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [applications, setApplications] = React.useState<JobApplication[]>([]);
  const [columns, setColumns] = React.useState<ApplicationPipelineColumn[]>(
    DEFAULT_APPLICATION_COLUMNS,
  );
  const [cvs, setCvs] = React.useState<CVDocument[]>([]);
  const [coverLetters, setCoverLetters] = React.useState<CoverLetter[]>([]);
  const [analyses, setAnalyses] = React.useState<JobAnalysis[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [columnFilter, setColumnFilter] = React.useState<string>('all');
  const statusSeqRef = React.useRef<Record<string, number>>({});

  const fetchAll = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const workspace = await fetchApplicationsWorkspace(t);
      setApplications(workspace.applications);
      setColumns(workspace.columns);
      setCvs(workspace.cvs);
      setCoverLetters(workspace.coverLetters);
      setAnalyses(workspace.analyses);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const sortedColumns = React.useMemo(
    () => [...columns].sort((a, b) => a.order - b.order),
    [columns],
  );
  const cvMap = React.useMemo(() => new Map(cvs.map((c) => [c.id, c])), [cvs]);
  const letterMap = React.useMemo(
    () => new Map(coverLetters.map((l) => [l.id, l])),
    [coverLetters],
  );
  const analysisMap = React.useMemo(
    () => new Map(analyses.map((a) => [a.id, a])),
    [analyses],
  );

  const kpis = React.useMemo(
    () => computeApplicationKpis(applications),
    [applications],
  );

  const filteredApplications = React.useMemo(
    () =>
      filterApplicationsList(
        applications,
        searchQuery,
        columnFilter,
        sortedColumns,
        cvMap,
        letterMap,
      ),
    [applications, searchQuery, columnFilter, sortedColumns, cvMap, letterMap],
  );

  const handleQuickStatusChange = async (app: JobApplication, nextStatus: string) => {
    if (app.status === nextStatus) return;
    const prevStatus = app.status;
    const seq = (statusSeqRef.current[app.id] ?? 0) + 1;
    statusSeqRef.current[app.id] = seq;
    setApplications((prev) =>
      prev.map((item) => (item.id === app.id ? { ...item, status: nextStatus } : item)),
    );
    try {
      const updated = await patchApplicationStatusRequest(app.id, nextStatus, t);
      if (statusSeqRef.current[app.id] !== seq) return;
      if (updated) {
        setApplications((prev) =>
          prev.map((item) => (item.id === app.id ? updated : item)),
        );
      }
      pushToast({
        title: t('applications.statusUpdatedTitle'),
        description: t('applications.movedToStatusDesc', {
          company: app.companyName,
          status: getStatusDisplayLabel(nextStatus, sortedColumns, t),
        }),
        tone: 'success',
      });
    } catch (err) {
      if (statusSeqRef.current[app.id] !== seq) return;
      setApplications((prev) =>
        prev.map((item) => (item.id === app.id ? { ...item, status: prevStatus } : item)),
      );
      pushToast({
        title: t('applications.updateFailedTitle'),
        description:
          err instanceof Error
            ? err.message
            : t('applications.statusUpdateErrorFallback'),
        tone: 'error',
      });
    }
  };

  const handleApplicationSaved = (saved: JobApplication, isNew: boolean) => {
    setApplications((prev) =>
      isNew ? [saved, ...prev] : prev.map((a) => (a.id === saved.id ? saved : a)),
    );
  };

  const handleColumnsUpdated = (
    nextColumns: ApplicationPipelineColumn[],
    reassignment?: { fromColumnId: string; toColumnId: string; movedCount: number },
  ) => {
    const ordered = [...nextColumns].sort((a, b) => a.order - b.order);
    setColumns(ordered);
    if (reassignment && reassignment.movedCount > 0) {
      const LEGACY_BY_COL: Record<string, string> = {
        saved: 'tailoring',
        applied: 'screening',
        archived: 'rejected',
      };
      const legacyAlias = LEGACY_BY_COL[reassignment.fromColumnId];
      setApplications((prev) =>
        prev.map((app) =>
          app.status === reassignment.fromColumnId || (legacyAlias && app.status === legacyAlias)
            ? { ...app, status: reassignment.toColumnId }
            : app,
        ),
      );
    }
    if (columnFilter !== 'all' && !ordered.some((c) => c.id === columnFilter)) {
      setColumnFilter('all');
    }
  };

  return {
    applications,
    setApplications,
    sortedColumns,
    cvs,
    coverLetters,
    analyses,
    cvMap,
    letterMap,
    analysisMap,
    loading,
    loadError,
    fetchAll,
    searchQuery,
    setSearchQuery,
    columnFilter,
    setColumnFilter,
    kpis,
    filteredApplications,
    handleQuickStatusChange,
    handleApplicationSaved,
    handleColumnsUpdated,
  };
}
