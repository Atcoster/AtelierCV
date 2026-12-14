import {
  DEFAULT_APPLICATION_COLUMNS,
  type ApplicationPipelineColumn,
  type CoverLetter,
  type CVDocument,
  type JobAnalysis,
  type JobApplication,
} from '@/types';
import type { ApplicationsKpiSummary } from './applications-header-kpi';
import { resolveColumnIdForApp, type TranslateFn } from './column-helpers';

export interface ApplicationsWorkspaceData {
  applications: JobApplication[];
  columns: ApplicationPipelineColumn[];
  cvs: CVDocument[];
  coverLetters: CoverLetter[];
  analyses: JobAnalysis[];
}

export function computeApplicationKpis(
  applications: JobApplication[],
): ApplicationsKpiSummary {
  const total = applications.length;
  const active = applications.filter(
    (a) => a.status !== 'archived' && a.status !== 'rejected',
  ).length;
  const interviewing = applications.filter(
    (a) =>
      a.status === 'interviewing' ||
      a.status === 'screening' ||
      a.status.includes('interview') ||
      a.status.includes('screen'),
  ).length;
  const offers = applications.filter(
    (a) => a.status === 'offer' || a.status.includes('offer'),
  ).length;
  const connectedDocs = applications.filter(
    (a) => Boolean(a.cvId || a.coverLetterId || a.jobAnalysisId),
  ).length;
  return { total, active, interviewing, offers, connectedDocs };
}

export function filterApplicationsList(
  applications: JobApplication[],
  searchQuery: string,
  columnFilter: string,
  sortedColumns: ApplicationPipelineColumn[],
  cvMap: Map<string, CVDocument>,
  letterMap: Map<string, CoverLetter>,
): JobApplication[] {
  const q = searchQuery.trim().toLowerCase();
  return applications.filter((app) => {
    if (columnFilter !== 'all') {
      const resolvedCol = resolveColumnIdForApp(app.status, sortedColumns);
      if (app.status !== columnFilter && resolvedCol !== columnFilter) return false;
    }
    if (!q) return true;
    const linkedCv = app.cvId ? cvMap.get(app.cvId) : undefined;
    const linkedLetter = app.coverLetterId ? letterMap.get(app.coverLetterId) : undefined;
    return (
      app.companyName.toLowerCase().includes(q) ||
      app.roleTitle.toLowerCase().includes(q) ||
      (app.location ?? '').toLowerCase().includes(q) ||
      (app.salaryRange ?? '').toLowerCase().includes(q) ||
      (app.recruiterName ?? '').toLowerCase().includes(q) ||
      (app.nextStep ?? '').toLowerCase().includes(q) ||
      (app.notes ?? '').toLowerCase().includes(q) ||
      (linkedCv?.title.toLowerCase().includes(q) ?? false) ||
      (linkedLetter?.title.toLowerCase().includes(q) ?? false)
    );
  });
}

export async function fetchApplicationsWorkspace(
  t: TranslateFn,
): Promise<ApplicationsWorkspaceData> {
  const [appsRes, cvsRes, lettersRes, analysesRes] = await Promise.all([
    fetch('/api/applications'),
    fetch('/api/cvs'),
    fetch('/api/cover-letters'),
    fetch('/api/analyses'),
  ]);

  if (!appsRes.ok) {
    const errData = (await appsRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || t('applications.loadErrorFallback'));
  }

  const appsJson = (await appsRes.json()) as
    | { applications?: JobApplication[]; columns?: ApplicationPipelineColumn[] }
    | JobApplication[];
  const cvsJson = cvsRes.ok
    ? ((await cvsRes.json()) as { cvs?: CVDocument[] } | CVDocument[])
    : [];
  const lettersJson = lettersRes.ok
    ? ((await lettersRes.json()) as { coverLetters?: CoverLetter[] } | CoverLetter[])
    : [];
  const analysesJson = analysesRes.ok
    ? ((await analysesRes.json()) as { analyses?: JobAnalysis[] } | JobAnalysis[])
    : [];

  const applications = Array.isArray(appsJson)
    ? appsJson
    : (appsJson.applications ?? []);
  const columns =
    !Array.isArray(appsJson) &&
    Array.isArray(appsJson.columns) &&
    appsJson.columns.length > 0
      ? [...appsJson.columns].sort((a, b) => a.order - b.order)
      : DEFAULT_APPLICATION_COLUMNS;

  return {
    applications,
    columns,
    cvs: Array.isArray(cvsJson) ? cvsJson : (cvsJson.cvs ?? []),
    coverLetters: Array.isArray(lettersJson)
      ? lettersJson
      : (lettersJson.coverLetters ?? []),
    analyses: Array.isArray(analysesJson)
      ? analysesJson
      : (analysesJson.analyses ?? []),
  };
}

export async function patchApplicationStatusRequest(
  appId: string,
  status: string,
  t: TranslateFn,
): Promise<JobApplication | undefined> {
  const res = await fetch(`/api/applications/${appId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || t('applications.statusUpdateErrorFallback'));
  }
  const data = (await res.json()) as { application?: JobApplication };
  return data.application;
}

export async function deleteApplicationRequest(
  appId: string,
  t: TranslateFn,
): Promise<void> {
  const res = await fetch(`/api/applications/${appId}`, { method: 'DELETE' });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || t('applications.deleteErrorFallback'));
  }
}
