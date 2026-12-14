import type { ApplicationPipelineColumn, CVDocument, JobApplication } from '@/types';
import { APPLICATION_STATUS_META } from './formatters';

export interface PipelineChartDatum {
  id: string;
  label: string;
  labelKey?: string | null;
  count: number;
  pctOfMax: number;
}

export interface AtsScoreDatum {
  id: string;
  title: string;
  score: number;
}

export interface WeeklyActivityDatum {
  key: string;
  shortDate: string;
  count: number;
  pctOfMax: number;
  isCurrent: boolean;
}

const DEFAULT_STAGES: Array<{ id: string; label: string; labelKey: string }> = [
  { id: 'saved', label: 'Saved', labelKey: 'applications.statusSaved' },
  { id: 'applied', label: 'Applied', labelKey: 'applications.statusApplied' },
  { id: 'interviewing', label: 'Interviewing', labelKey: 'applications.statusInterviewing' },
  { id: 'offer', label: 'Offer', labelKey: 'applications.statusOffer' },
];

/** Aggregates real job applications across active pipeline stages. */
export function buildPipelineSeries(
  applications: JobApplication[],
  columns: ApplicationPipelineColumn[] = [],
): PipelineChartDatum[] {
  const counts = new Map<string, number>();
  for (const app of applications) {
    const bucket = columns.length > 0
      ? app.status
      : (APPLICATION_STATUS_META[app.status]?.column ?? 'saved');
    counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
  }

  const stageDefs = columns.length > 0
    ? columns
        .filter((col) => col.id !== 'archived')
        .sort((a, b) => a.order - b.order)
        .map((col) => ({
          id: col.id,
          label: col.label,
          labelKey: col.isDefault ? (APPLICATION_STATUS_META[col.id]?.labelKey ?? null) : null,
        }))
    : DEFAULT_STAGES;

  const maxCount = Math.max(1, ...stageDefs.map((s) => counts.get(s.id) ?? 0));
  return stageDefs.map((stage) => {
    const count = counts.get(stage.id) ?? 0;
    return {
      id: stage.id,
      label: stage.label,
      labelKey: stage.labelKey,
      count,
      pctOfMax: Math.round((count / maxCount) * 100),
    };
  });
}

/** Collects audited CVs' real ATS scores and average across them. */
export function buildAtsScoreSeries(cvs: CVDocument[]): {
  items: AtsScoreDatum[];
  averageScore: number | null;
} {
  const scored = cvs
    .filter((cv) => typeof cv.atsReport?.score === 'number')
    .slice(0, 6)
    .map((cv) => ({
      id: cv.id,
      title: cv.title,
      score: Math.max(0, Math.min(100, Math.round(cv.atsReport!.score))),
    }));

  if (scored.length === 0) {
    return { items: [], averageScore: null };
  }
  const sum = scored.reduce((acc, item) => acc + item.score, 0);
  return {
    items: scored,
    averageScore: Math.round(sum / scored.length),
  };
}

/** Buckets real CV updates and job applications across the last 8 weeks. */
export function buildWeeklyActivitySeries(
  cvs: CVDocument[],
  applications: JobApplication[],
  now = new Date(),
): { weeks: WeeklyActivityDatum[]; totalRecentActions: number } {
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const endTs = now.getTime();
  const buckets = new Array<number>(8).fill(0);

  const pushTimestamp = (iso?: string | null) => {
    if (!iso) return;
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts) || ts > endTs) return;
    const weeksAgo = Math.floor((endTs - ts) / msPerWeek);
    if (weeksAgo >= 0 && weeksAgo < 8) {
      const idx = 7 - weeksAgo;
      buckets[idx] = (buckets[idx] ?? 0) + 1;
    }
  };

  for (const cv of cvs) pushTimestamp(cv.updatedAt || cv.createdAt);
  for (const app of applications) pushTimestamp(app.appliedAt || app.updatedAt || app.createdAt);

  const maxCount = Math.max(1, ...buckets);
  const totalRecentActions = buckets.reduce((acc, n) => acc + n, 0);
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

  return {
    totalRecentActions,
    weeks: buckets.map((count, idx) => {
      const weeksBack = 7 - idx;
      const bucketDate = new Date(endTs - weeksBack * msPerWeek);
      return {
        key: `w-${idx}`,
        shortDate: fmt.format(bucketDate),
        count,
        pctOfMax: Math.round((count / maxCount) * 100),
        isCurrent: idx === 7,
      };
    }),
  };
}
