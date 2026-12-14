import { Link } from 'react-router';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import { DashboardChartTooltip, useReducedChartMotion } from './dashboard-chart-tooltip';
import { buildProfileRadarSeries } from './dashboard-profile-metrics';

/** Recharts RadarChart visualizing 5 real CareerProfile strength pillars (0–100%). */
export function DashboardProfileRadar({
  profile,
  profileCompleteness,
}: {
  profile: CareerProfile | null;
  profileCompleteness: number;
}) {
  const { t } = useI18n();
  const reducedMotion = useReducedChartMotion();

  const data = buildProfileRadarSeries(profile).map((pillar) => ({
    ...pillar,
    displayLabel: t(pillar.labelKey),
  }));

  return (
    <Card surface="tile" padding="md" className="min-w-0 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
            {t('dashboard.chartProfileTitle')}
          </h2>
          <p className="text-[11.5px] text-[var(--ink-muted)] truncate">
            {t('dashboard.chartProfileSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/profile"
            className="text-[12px] font-semibold text-[var(--accent-fg)] hover:underline"
          >
            {t('dashboard.quickProfile')}
          </Link>
          <Badge tone={profileCompleteness >= 80 ? 'success' : 'accent'} className="font-mono tabular-nums">
            {profileCompleteness}%
          </Badge>
        </div>
      </div>

      <div className="min-w-0 h-[205px] w-full" aria-label={t('dashboard.chartProfileTitle')}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <RadarChart data={data} cx="50%" cy="50%" outerRadius="58%" margin={{ top: 8, right: 24, bottom: 8, left: 24 }}>
            <PolarGrid stroke="var(--border-hairline)" />
            <PolarAngleAxis
              dataKey="displayLabel"
              tick={{ fill: 'var(--ink-secondary)', fontSize: 11 }}
            />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Tooltip content={<DashboardChartTooltip suffix="%" />} />
            <Radar
              dataKey="score"
              stroke="var(--accent-fg)"
              strokeWidth={2}
              fill="var(--accent)"
              fillOpacity={0.28}
              dot={{ r: 3, fill: 'var(--accent-fg)', strokeWidth: 0 }}
              isAnimationActive={!reducedMotion}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
