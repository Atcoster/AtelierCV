import { useNavigate } from 'react-router';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { DashboardChartTooltip, useReducedChartMotion } from './dashboard-chart-tooltip';
import type { PipelineChartDatum } from './dashboard-metrics';

function truncateLabel(raw: string, maxLen = 13): string {
  return raw.length > maxLen ? `${raw.slice(0, maxLen - 1)}…` : raw;
}

/** Vertical Recharts BarChart of job application pipeline stages with real stage axes even at zero. */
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

  const data = series.slice(0, 6).map((item) => {
    const full = item.labelKey ? t(item.labelKey) : item.label;
    return {
      ...item,
      displayLabel: full,
      shortLabel: truncateLabel(full, 12),
    };
  });

  return (
    <Card surface="tile" padding="md" className="min-w-0 flex flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
            {t('dashboard.chartPipelineTitle')}
          </h2>
          <p className="text-[11.5px] text-[var(--ink-muted)] truncate">
            {t('dashboard.chartPipelineSubtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/applications')}
            className="text-[12px] font-semibold text-[var(--accent-fg)] hover:underline"
          >
            {t('dashboard.openTracker')}
          </button>
          <Badge tone="neutral" className="font-mono tabular-nums">
            {totalCount}
          </Badge>
        </div>
      </div>

      <div className="relative min-w-0 h-[205px] w-full" aria-label={t('dashboard.chartPipelineTitle')}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={data} margin={{ top: 18, right: 8, left: -12, bottom: 2 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-hairline)" />
            <XAxis
              dataKey="shortLabel"
              interval={0}
              tickLine={false}
              axisLine={{ stroke: 'var(--border-hairline)' }}
              tick={{ fill: 'var(--ink-secondary)', fontSize: 11 }}
            />
            <YAxis
              allowDecimals={false}
              domain={totalCount === 0 ? [0, 4] : [0, 'auto']}
              width={26}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
            />
            <Tooltip cursor={{ fill: 'var(--bg-tray)' }} content={<DashboardChartTooltip />} />
            <Bar
              dataKey="count"
              radius={[6, 6, 0, 0]}
              maxBarSize={36}
              isAnimationActive={!reducedMotion}
              style={{ cursor: 'pointer' }}
              onClick={() => navigate('/applications')}
            >
              {data.map((entry) => (
                <Cell key={entry.id} fill={entry.color} />
              ))}
              {totalCount > 0 && (
                <LabelList dataKey="count" position="top" fill="var(--ink-primary)" fontSize={11} fontWeight={600} />
              )}
            </Bar>
          </BarChart>
        </ResponsiveContainer>

        {totalCount === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-4 text-center">
            <p className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] text-[var(--ink-secondary)]">
              {t('dashboard.chartPipelineEmpty')}
            </p>
            <Button size="sm" variant="outline" onClick={() => navigate('/applications')}>
              {t('dashboard.trackApplication')}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
