import { Link } from 'react-router';
import { ArrowUpRight, Briefcase, FileText, Mail } from 'lucide-react';
import { PolarAngleAxis, RadialBar, RadialBarChart } from 'recharts';
import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import { useReducedChartMotion } from './dashboard-chart-tooltip';

/** Crisp Recharts radial donut encoding real profile completeness (0–100%). */
export function ProfileReadinessRing({ pct }: { pct: number }) {
  const safePct = Math.max(0, Math.min(100, Math.round(pct)));
  const reducedMotion = useReducedChartMotion();
  const data = [{ name: 'readiness', value: safePct, fill: 'var(--accent-fg)' }];

  return (
    <div className="relative inline-flex h-[58px] w-[58px] shrink-0 items-center justify-center">
      <RadialBarChart
        width={58}
        height={58}
        cx={29}
        cy={29}
        innerRadius={21}
        outerRadius={27}
        barSize={5}
        data={data}
        startAngle={90}
        endAngle={-270}
        aria-hidden="true"
      >
        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
        <RadialBar
          background={{ fill: 'var(--border-hairline)' }}
          dataKey="value"
          cornerRadius={6}
          isAnimationActive={!reducedMotion}
        />
      </RadialBarChart>
      <span className="pointer-events-none absolute font-mono text-[11.5px] font-semibold tabular-nums text-[var(--ink-primary)]">
        {safePct}%
      </span>
    </div>
  );
}

interface DashboardKpiStripProps {
  profile: CareerProfile | null;
  profileCompleteness: number;
  cvsCount: number;
  averageAtsScore: number | null;
  activeApplicationsCount: number;
  interviewingCount: number;
  offerCount: number;
  coverLettersCount: number;
}

export function DashboardKpiStrip({
  profile,
  profileCompleteness,
  cvsCount,
  averageAtsScore,
  activeApplicationsCount,
  interviewingCount,
  offerCount,
  coverLettersCount,
}: DashboardKpiStripProps) {
  const { t } = useI18n();
  const rolesCount = profile?.workExperience.length ?? 0;
  const skillsCount = profile?.skills.length ?? 0;

  const atsBadgeTone =
    averageAtsScore === null
      ? 'neutral'
      : averageAtsScore >= 85
        ? 'success'
        : averageAtsScore >= 70
          ? 'accent'
          : 'warning';

  const cardClass =
    'group rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

  return (
    <section
      aria-label={t('dashboard.metricsAria')}
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
    >
      <Link to="/profile" className={cardClass}>
        <Card
          surface="tile"
          padding="md"
          className="h-full flex items-center gap-3.5 hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          <ProfileReadinessRing pct={profileCompleteness} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[12px] font-medium text-[var(--ink-muted)] truncate">
                {t('dashboard.statProfile')}
              </p>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-muted)] group-hover:text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
            </div>
            <p className="mt-0.5 text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
              {profile
                ? t('dashboard.kpiProfileMeta', { roles: rolesCount, skills: skillsCount })
                : t('dashboard.quickProfile')}
            </p>
            <p className="text-[11.5px] text-[var(--ink-secondary)] truncate">
              {t('dashboard.quickProfile')}
            </p>
          </div>
        </Card>
      </Link>

      <Link to="/cvs" className={cardClass}>
        <Card
          surface="tile"
          padding="md"
          className="h-full flex flex-col justify-between gap-2 hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-muted)]">
              <FileText className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
              {t('dashboard.totalCvs')}
            </span>
            <Badge tone={atsBadgeTone} className="tabular-nums">
              {averageAtsScore !== null ? `${averageAtsScore}/100 ATS` : t('dashboard.atsUnaudited')}
            </Badge>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[26px] leading-none font-semibold tabular-nums text-[var(--ink-primary)]">
              {cvsCount}
            </span>
            <span className="text-[12px] font-medium text-[var(--ink-secondary)] group-hover:text-[var(--accent-fg)]">
              {t('dashboard.viewAllCvs')}
            </span>
          </div>
        </Card>
      </Link>

      <Link to="/applications" className={cardClass}>
        <Card
          surface="tile"
          padding="md"
          className="h-full flex flex-col justify-between gap-2 hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-muted)]">
              <Briefcase className="h-3.5 w-3.5 text-[var(--semantic-info)]" aria-hidden="true" />
              {t('dashboard.statApplications')}
            </span>
            {interviewingCount + offerCount > 0 && (
              <Badge tone={offerCount > 0 ? 'success' : 'warning'} className="tabular-nums">
                {t('dashboard.kpiInterviewsTag', { count: interviewingCount + offerCount })}
              </Badge>
            )}
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[26px] leading-none font-semibold tabular-nums text-[var(--ink-primary)]">
              {activeApplicationsCount}
            </span>
            <span className="text-[12px] font-medium text-[var(--ink-secondary)] group-hover:text-[var(--accent-fg)]">
              {activeApplicationsCount > 0 ? t('dashboard.openTracker') : t('dashboard.trackApplication')}
            </span>
          </div>
        </Card>
      </Link>

      <Link to="/cover-letters" className={cardClass}>
        <Card
          surface="tile"
          padding="md"
          className="h-full flex flex-col justify-between gap-2 hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-muted)]">
              <Mail className="h-3.5 w-3.5 text-[var(--semantic-warning)]" aria-hidden="true" />
              {t('dashboard.statCoverLetters')}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-muted)] group-hover:text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[26px] leading-none font-semibold tabular-nums text-[var(--ink-primary)]">
              {coverLettersCount}
            </span>
            <span className="text-[12px] font-medium text-[var(--ink-secondary)] truncate">
              {t('dashboard.kpiCoverLettersSub')}
            </span>
          </div>
        </Card>
      </Link>
    </section>
  );
}
