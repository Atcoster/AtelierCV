import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { DashboardChartTooltip, useReducedChartMotion } from './dashboard-chart-tooltip';
import type { WeeklyActivityDatum } from './dashboard-metrics';

/** Compact circular Recharts donut encoding real profile completeness (0–100%). */
export function ProfileReadinessRing({ pct }: { pct: number }) {
  const safePct = Math.max(0, Math.min(100, Math.round(pct)));
  const reducedMotion = useReducedChartMotion();
  const data = [
    { name: 'done', value: safePct },
    { name: 'rest', value: Math.max(0, 100 - safePct) },
  ];

  return (
    <div className="relative inline-flex h-12 w-12 shrink-0 items-center justify-center">
      <PieChart width={48} height={48} aria-hidden="true">
        <Pie
          data={data}
          dataKey="value"
          cx={23}
          cy={23}
          innerRadius={16}
          outerRadius={21}
          startAngle={90}
          endAngle={-270}
          stroke="none"
          isAnimationActive={!reducedMotion}
        >
          <Cell fill="var(--accent)" />
          <Cell fill="var(--border-strong)" />
        </Pie>
      </PieChart>
      <span className="pointer-events-none absolute font-mono text-[11px] font-semibold tabular-nums text-[var(--ink-primary)]">
        {safePct}%
      </span>
    </div>
  );
}

/** Recharts area chart tracking real CV updates and applications over the last 8 weeks. */
export function DashboardActivityChart({
  weeks,
  totalActions,
}: {
  weeks: WeeklyActivityDatum[];
  totalActions: number;
}) {
  const { t } = useI18n();
  const reducedMotion = useReducedChartMotion();

  return (
    <Card surface="tile" padding="md" className="flex flex-col justify-between gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
          {t('dashboard.chartActivityTitle')}
        </h2>
        <span className="font-mono text-[12px] font-semibold tabular-nums text-[var(--ink-primary)]">
          {totalActions}
        </span>
      </div>

      {totalActions === 0 ? (
        <div className="py-8 text-center">
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {t('dashboard.chartActivityEmpty')}
          </p>
        </div>
      ) : (
        <div>
          <div className="h-[164px] w-full" aria-label={t('dashboard.chartActivityTitle')}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeks} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="atelierActivityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.26} />
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="shortDate"
                  tickLine={false}
                  axisLine={{ stroke: 'var(--border-hairline)' }}
                  tick={{ fill: 'var(--ink-muted)', fontSize: 10 }}
                  interval="preserveStartEnd"
                />
                <Tooltip content={<DashboardChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  fill="url(#atelierActivityFill)"
                  dot={{ r: 3, fill: 'var(--accent)', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: 'var(--accent)' }}
                  isAnimationActive={!reducedMotion}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-[var(--ink-muted)]">
            {t('dashboard.chartActivitySubtitle')}
          </p>
        </div>
      )}
    </Card>
  );
}
