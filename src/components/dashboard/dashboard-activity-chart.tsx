import * as React from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { DashboardChartTooltip, useReducedChartMotion } from './dashboard-chart-tooltip';
import type { WeeklyActivityDatum } from './dashboard-metrics';

/** Recharts ComposedChart combining stacked activity bars (CVs, applications, letters) with a trend area. */
export function DashboardActivityChart({ weeks }: { weeks: WeeklyActivityDatum[] }) {
  const { t } = useI18n();
  const reducedMotion = useReducedChartMotion();
  const [range, setRange] = React.useState<'4w' | '8w'>('8w');

  const visibleWeeks = React.useMemo(
    () => (range === '4w' ? weeks.slice(-4) : weeks),
    [weeks, range],
  );
  const rangeTotal = React.useMemo(
    () => visibleWeeks.reduce((acc, w) => acc + w.count, 0),
    [visibleWeeks],
  );

  const legendItems = [
    { key: 'cvs', label: t('dashboard.legendCvs'), color: 'var(--accent)' },
    { key: 'apps', label: t('dashboard.legendApps'), color: 'var(--semantic-info)' },
    { key: 'letters', label: t('dashboard.legendLetters'), color: 'var(--semantic-warning)' },
  ];

  return (
    <Card surface="tile" padding="md" className="min-w-0 flex flex-col justify-between gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
            {t('dashboard.chartActivityTitle')}
          </h2>
          <p className="text-[11.5px] text-[var(--ink-muted)] truncate">
            {t('dashboard.chartActivitySubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-0.5">
            {(['4w', '8w'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                data-touch-compact=""
                aria-pressed={range === opt}
                onClick={() => setRange(opt)}
                className={`min-h-[32px] min-w-[40px] sm:min-h-[24px] sm:min-w-0 sm:h-6 rounded-md px-2 font-mono text-[11px] font-medium transition-colors duration-150 ${
                  range === opt
                    ? 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {t(opt === '4w' ? 'dashboard.range4w' : 'dashboard.range8w')}
              </button>
            ))}
          </div>
          <Badge tone="neutral" className="font-mono tabular-nums">
            {rangeTotal}
          </Badge>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--ink-secondary)]">
        {legendItems.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            {item.label}
          </span>
        ))}
      </div>

      <div className="relative h-[205px] w-full min-w-0" aria-label={t('dashboard.chartActivityTitle')}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart data={visibleWeeks} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="atelierActivityArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--accent-fg)" stopOpacity={0.22} />
                <stop offset="95%" stopColor="var(--accent-fg)" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-hairline)" />
            <XAxis
              dataKey="shortDate"
              tickLine={false}
              axisLine={{ stroke: 'var(--border-hairline)' }}
              tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
              interval={range === '4w' ? 0 : 'preserveStartEnd'}
            />
            <YAxis
              allowDecimals={false}
              domain={rangeTotal === 0 ? [0, 4] : [0, 'auto']}
              width={28}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--ink-muted)', fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: 'var(--bg-tray)', fillOpacity: 0.6 }}
              content={<DashboardChartTooltip hideKeys={['count']} />}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="none"
              fill="url(#atelierActivityArea)"
              isAnimationActive={!reducedMotion}
            />
            <Bar
              dataKey="cvsCount"
              name={t('dashboard.legendCvs')}
              stackId="activity"
              fill="var(--accent)"
              maxBarSize={24}
              radius={[2, 2, 0, 0]}
              isAnimationActive={!reducedMotion}
            />
            <Bar
              dataKey="appsCount"
              name={t('dashboard.legendApps')}
              stackId="activity"
              fill="var(--semantic-info)"
              maxBarSize={24}
              radius={[2, 2, 0, 0]}
              isAnimationActive={!reducedMotion}
            />
            <Bar
              dataKey="lettersCount"
              name={t('dashboard.legendLetters')}
              stackId="activity"
              fill="var(--semantic-warning)"
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!reducedMotion}
            />
            <Line
              type="monotone"
              dataKey="count"
              stroke="var(--accent-fg)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--bg-tile)', stroke: 'var(--accent-fg)', strokeWidth: 2 }}
              activeDot={{ r: 4.5, fill: 'var(--accent-fg)' }}
              isAnimationActive={!reducedMotion}
            />
          </ComposedChart>
        </ResponsiveContainer>

        {rangeTotal === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] text-[var(--ink-secondary)]">
              {t('dashboard.chartActivityEmpty')}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
