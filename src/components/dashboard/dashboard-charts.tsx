import { useNavigate } from 'react-router';
import {
  Bar,
  BarChart,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { DashboardChartTooltip, useReducedChartMotion } from './dashboard-chart-tooltip';
import type { AtsScoreDatum, PipelineChartDatum } from './dashboard-metrics';

export { DashboardActivityChart, ProfileReadinessRing } from './dashboard-activity-chart';

function truncateLabel(raw: string, maxLen = 14): string {
  return raw.length > maxLen ? `${raw.slice(0, maxLen - 1)}…` : raw;
}

/** Horizontal Recharts bar chart of tracked job applications with direct counts. */
export function DashboardPipelineChart({
  series,
  totalCount,
}: {
  series: PipelineChartDatum[];
  totalCount: number;
}) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const reducedMotion = useReducedChartMotion();

  const data = series.slice(0, 5).map((item) => {
    const full = item.labelKey ? t(item.labelKey) : item.label;
    return {
      ...item,
      displayLabel: full,
      shortLabel: truncateLabel(full, 13),
    };
  });

  return (
    <Card surface="tile" padding="md" className="min-w-0 flex flex-col justify-between gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
          {t('dashboard.chartPipelineTitle')}
        </h2>
        <span className="font-mono text-[12px] tabular-nums text-[var(--ink-muted)]">
          {totalCount}
        </span>
      </div>

      {totalCount === 0 ? (
        <div className="py-8 text-center space-y-2.5">
          <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('dashboard.chartPipelineEmpty')}</p>
          <button type="button" onClick={() => navigate('/applications')} className="text-[12.5px] font-semibold text-[var(--accent-fg)] hover:underline">
            {t('dashboard.chartPipelineCta')}
          </button>
        </div>
      ) : (
        <div className="min-w-0 h-[180px] w-full" aria-label={t('dashboard.chartPipelineTitle')}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 28, left: 0, bottom: 4 }}>
              <XAxis type="number" hide allowDecimals={false} />
              <YAxis type="category" dataKey="shortLabel" width={88} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-secondary)', fontSize: 12 }} />
              <Tooltip cursor={{ fill: 'var(--bg-tray)' }} content={<DashboardChartTooltip />} />
              <Bar dataKey="count" fill="var(--accent)" radius={[0, 6, 6, 0]} barSize={16} isAnimationActive={!reducedMotion} style={{ cursor: 'pointer' }} onClick={() => navigate('/applications')}>
                <LabelList dataKey="count" position="right" fill="var(--ink-primary)" fontSize={11} fontWeight={600} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

/** Compares real ATS audit scores across recent CVs against an 80-point benchmark line. */
export function DashboardAtsChart({
  items,
  averageScore,
}: {
  items: AtsScoreDatum[];
  averageScore: number | null;
}) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const reducedMotion = useReducedChartMotion();

  const data = items.slice(0, 5).map((item) => ({
    ...item,
    shortTitle: truncateLabel(item.title, 15),
  }));

  return (
    <Card surface="tile" padding="md" className="min-w-0 flex flex-col justify-between gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
          {t('dashboard.chartAtsTitle')}
        </h2>
        <span className="font-mono text-[12px] font-semibold tabular-nums text-[var(--accent-fg)]">
          {averageScore !== null ? `${averageScore}/100` : t('dashboard.atsUnaudited')}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center space-y-2.5">
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {t('dashboard.chartAtsEmpty')}
          </p>
          <button
            type="button"
            onClick={() => navigate('/cvs')}
            className="text-[12.5px] font-semibold text-[var(--accent-fg)] hover:underline"
          >
            {t('dashboard.viewAllCvs')}
          </button>
        </div>
      ) : (
        <div className="min-w-0">
          <div className="min-w-0 h-[164px] w-full" aria-label={t('dashboard.chartAtsTitle')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ top: 4, right: 34, left: 0, bottom: 4 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="shortTitle"
                  width={96}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--ink-secondary)', fontSize: 12 }}
                />
                <ReferenceLine x={80} stroke="var(--border-strong)" strokeDasharray="3 3" />
                <Tooltip
                  cursor={{ fill: 'var(--bg-tray)' }}
                  content={<DashboardChartTooltip suffix="%" />}
                />
                <Bar
                  dataKey="score"
                  fill="var(--accent)"
                  radius={[0, 6, 6, 0]}
                  barSize={16}
                  isAnimationActive={!reducedMotion}
                  style={{ cursor: 'pointer' }}
                  onClick={(entry) => {
                    const id = (entry as { id?: string } | undefined)?.id;
                    if (id) navigate(`/editor/${id}`);
                  }}
                >
                  <LabelList
                    dataKey="score"
                    position="right"
                    fill="var(--ink-primary)"
                    fontSize={11}
                    fontWeight={600}
                    formatter={(v) => `${String(v ?? '')}%`}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {t('dashboard.chartAtsTarget')}
          </p>
        </div>
      )}
    </Card>
  );
}
