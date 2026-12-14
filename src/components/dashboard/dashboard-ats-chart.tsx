import * as React from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVDocument } from '@/types';
import { DashboardChartTooltip, useReducedChartMotion } from './dashboard-chart-tooltip';
import type { AtsScoreDatum } from './dashboard-metrics';
import { buildAtsHealthBreakdown } from './dashboard-profile-metrics';

function formatCompareLabel(raw: string, maxLen = 16): string {
  const sepIdx = raw.indexOf(' — ');
  const compact = sepIdx > 0 && sepIdx < 24 ? raw.slice(sepIdx + 3).trim() : raw.trim();
  const label = compact || raw;
  return label.length > maxLen ? `${label.slice(0, maxLen - 1)}…` : label;
}

function SingleLineYAxisTick({
  x = 0,
  y = 0,
  payload,
}: {
  x?: number | string;
  y?: number | string;
  payload?: { value?: string };
}) {
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fill="var(--ink-secondary)" fontSize={11.5}>
      {payload?.value ?? ''}
    </text>
  );
}

function resolveScoreColor(score: number): string {
  if (score >= 85) return 'var(--semantic-success)';
  if (score >= 70) return 'var(--accent-fg)';
  return 'var(--semantic-warning)';
}

/** Smart Recharts ATS visualization: semicircular gauge + breakdown for 1 CV, comparative bar chart for 2+. */
export function DashboardAtsChart({
  items,
  averageScore,
  cvs,
}: {
  items: AtsScoreDatum[];
  averageScore: number | null;
  cvs: CVDocument[];
}) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const reducedMotion = useReducedChartMotion();
  const [viewMode, setViewMode] = React.useState<'detail' | 'compare'>(
    items.length >= 2 ? 'compare' : 'detail',
  );

  React.useEffect(() => {
    setViewMode(items.length >= 2 ? 'compare' : 'detail');
  }, [items.length]);

  const featuredItem = items[0];
  const featuredCv = featuredItem ? cvs.find((cv) => cv.id === featuredItem.id) : undefined;
  const breakdown = React.useMemo(() => buildAtsHealthBreakdown(featuredCv), [featuredCv]);
  const compareData = items.slice(0, 5).map((item) => ({ ...item, shortTitle: formatCompareLabel(item.title) }));
  const gaugeData = breakdown
    ? [{ name: featuredCv?.title ?? 'ATS', value: breakdown.score, fill: resolveScoreColor(breakdown.score) }]
    : [];

  return (
    <Card surface="tile" padding="md" className="min-w-0 flex flex-col justify-between gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
            {t('dashboard.chartAtsTitle')}
          </h2>
          <p className="text-[11.5px] text-[var(--ink-muted)] truncate">{t('dashboard.chartAtsTarget')}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {items.length >= 2 && (
            <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-0.5">
              {(['detail', 'compare'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  data-touch-compact=""
                  aria-pressed={viewMode === mode}
                  onClick={() => setViewMode(mode)}
                  className={`min-h-[32px] sm:min-h-[24px] sm:h-6 rounded-md px-2.5 sm:px-2 text-[11px] font-medium transition-colors duration-150 ${
                    viewMode === mode
                      ? 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {t(mode === 'detail' ? 'dashboard.atsDetailMode' : 'dashboard.atsCompareMode')}
                </button>
              ))}
            </div>
          )}
          <Badge tone={averageScore === null ? 'neutral' : averageScore >= 85 ? 'success' : 'accent'} className="font-mono tabular-nums">
            {averageScore !== null ? `${averageScore}/100` : t('dashboard.atsUnaudited')}
          </Badge>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center gap-2.5">
          <ShieldCheck className="h-7 w-7 text-[var(--ink-muted)]" aria-hidden="true" />
          <p className="max-w-[260px] text-[12.5px] text-[var(--ink-secondary)]">{t('dashboard.chartAtsEmpty')}</p>
          <Button size="sm" variant="outline" onClick={() => navigate('/cvs')}>{t('dashboard.viewAllCvs')}</Button>
        </div>
      ) : viewMode === 'compare' && items.length >= 2 ? (
        <div className="min-w-0 h-[218px] w-full" aria-label={t('dashboard.chartAtsTitle')}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={compareData} layout="vertical" margin={{ top: 6, right: 34, left: 0, bottom: 2 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-hairline)" />
              <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={{ stroke: 'var(--border-hairline)' }} tick={{ fill: 'var(--ink-muted)', fontSize: 11 }} />
              <YAxis type="category" dataKey="shortTitle" width={98} tickLine={false} axisLine={false} tick={<SingleLineYAxisTick />} />
              <ReferenceLine x={80} stroke="var(--accent-fg)" strokeDasharray="3 3" />
              <Tooltip cursor={{ fill: 'var(--bg-tray)' }} content={<DashboardChartTooltip suffix="%" />} />
              <Bar dataKey="score" radius={[0, 6, 6, 0]} maxBarSize={18} isAnimationActive={!reducedMotion} style={{ cursor: 'pointer' }} onClick={(entry) => { const id = (entry as { id?: string } | undefined)?.id; if (id) navigate(`/editor/${id}`); }}>
                {compareData.map((item) => (<Cell key={item.id} fill={resolveScoreColor(item.score)} />))}
                <LabelList dataKey="score" position="right" fill="var(--ink-primary)" fontSize={11} fontWeight={600} formatter={(v) => `${String(v ?? '')}%`} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : breakdown && featuredCv ? (
        <div className="flex flex-1 flex-col justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative h-[120px] w-[144px] shrink-0">
              <RadialBarChart width={144} height={120} cx={72} cy={76} innerRadius={44} outerRadius={60} barSize={11} data={gaugeData} startAngle={205} endAngle={-25}>
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar background={{ fill: 'var(--border-hairline)' }} dataKey="value" cornerRadius={8} isAnimationActive={!reducedMotion} />
              </RadialBarChart>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
                <span className="font-mono text-[24px] leading-none font-semibold tabular-nums text-[var(--ink-primary)]">{breakdown.score}</span>
                <span className="mt-0.5 font-mono text-[10.5px] text-[var(--ink-muted)]">/100</span>
              </div>
            </div>

            <div className="w-full min-w-0 flex-1 space-y-2.5">
              {[
                { label: t('dashboard.atsChecksPassed'), valueText: breakdown.totalChecks > 0 ? `${breakdown.passedChecks}/${breakdown.totalChecks}` : '—', pct: breakdown.totalChecks > 0 ? Math.round((breakdown.passedChecks / breakdown.totalChecks) * 100) : breakdown.score },
                { label: t('dashboard.atsQuantified'), valueText: `${breakdown.quantifiedBulletPercent}%`, pct: breakdown.quantifiedBulletPercent },
                { label: t('dashboard.atsKeywordMatch'), valueText: `${breakdown.keywordCoveragePercent}%`, pct: breakdown.keywordCoveragePercent },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="truncate text-[var(--ink-secondary)]">{row.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">{row.valueText}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-tray)]">
                    <div className="h-full rounded-full bg-[var(--accent)] origin-left" style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, row.pct / 100))})` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button type="button" onClick={() => navigate(`/editor/${featuredCv.id}`)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-1.5 text-left text-[12px] hover:border-[var(--border-strong)] transition-colors duration-150">
            <span className="truncate font-medium text-[var(--ink-primary)]">{featuredCv.title}</span>
            <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-[var(--accent-fg)]">
              {t('dashboard.atsOpenEditor')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      ) : null}
    </Card>
  );
}
