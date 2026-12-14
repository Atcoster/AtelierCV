import * as React from 'react';
import { Link } from 'react-router';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { ToolsStudioContext, ToolTabId } from './types';

export interface CareerReadinessStripProps {
  context: ToolsStudioContext;
  onSelectTab?: (tab: ToolTabId) => void;
}

/** Slim 1-line KPI readiness strip summarizing profile, ATS average, active apps, and saved analyses. */
export function CareerReadinessStrip({ context, onSelectTab }: CareerReadinessStripProps) {
  const { t } = useI18n();
  const { profile, profileCompleteness, cvs, analyses, applications } = context;

  const clampedScore = Math.max(0, Math.min(100, Math.round(profileCompleteness)));
  const atsScores = cvs
    .map((cv) => cv.atsReport?.score)
    .filter((score): score is number => typeof score === 'number' && Number.isFinite(score));
  const avgAts =
    atsScores.length > 0
      ? `${Math.round(atsScores.reduce((sum, score) => sum + score, 0) / atsScores.length)}%`
      : '—';
  const activeAppsCount = applications.filter(
    (app) => app.status !== 'archived' && app.status !== 'rejected',
  ).length;

  const isEmptyProfile = Boolean(
    profile && profile.workExperience.length === 0 && profile.skills.length === 0,
  );

  const nextAction = React.useMemo<{ tab: ToolTabId; label: string } | null>(() => {
    if (isEmptyProfile || !onSelectTab) return null;
    if (cvs.length > 0 && (atsScores.length === 0 || Math.min(...atsScores) < 85 || clampedScore < 85)) {
      const lowCount = Math.max(1, cvs.filter((c) => (c.atsReport?.score ?? 0) < 85).length);
      return { tab: 'quality-check', label: t('tools.readinessNextActionFix', { count: lowCount }) };
    }
    if (analyses.length > 0) return { tab: 'skills-gap', label: t('tools.readinessNextActionGap') };
    if (activeAppsCount > 0) return { tab: 'outreach', label: t('tools.readinessNextActionOutreach') };
    return null;
  }, [activeAppsCount, analyses.length, atsScores, clampedScore, cvs, isEmptyProfile, onSelectTab, t]);

  const linkClass =
    'inline-flex items-center gap-2 rounded-md px-1.5 min-h-[44px] sm:min-h-0 sm:py-0.5 text-[12.5px] text-[var(--ink-secondary)] hover:text-[var(--accent-fg)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

  return (
    <div className="space-y-2">
      <div
        role="region"
        aria-label={t('dashboard.metricsAria')}
        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3.5 py-2 flex flex-wrap items-center gap-x-4 gap-y-1.5"
      >
        <Link to="/profile" className={linkClass}>
          <span className="font-medium text-[var(--ink-muted)]">{t('dashboard.statProfile')}</span>
          <span className="font-mono tabular-nums font-semibold text-[var(--ink-primary)]">
            {clampedScore}%
          </span>
          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-1.5 w-12 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-hairline)] overflow-hidden"
          >
            <span
              className="block h-full w-full origin-left bg-[var(--accent)] transition-transform duration-200 ease-[var(--ease-atelier)]"
              style={{ transform: `scaleX(${clampedScore / 100})` }}
            />
          </span>
        </Link>

        <span className="hidden sm:inline text-[var(--border-strong)]" aria-hidden="true">·</span>

        <Link to="/cvs" className={linkClass}>
          <span className="font-medium text-[var(--ink-muted)]">{t('tools.avgAtsLabel')}</span>
          <span className="font-mono tabular-nums font-semibold text-[var(--ink-primary)]">
            {cvs.length} · {avgAts}
          </span>
        </Link>

        <span className="hidden sm:inline text-[var(--border-strong)]" aria-hidden="true">·</span>

        <Link to="/applications" className={linkClass}>
          <span className="font-medium text-[var(--ink-muted)]">{t('dashboard.statApplications')}</span>
          <span className="font-mono tabular-nums font-semibold text-[var(--ink-primary)]">
            {activeAppsCount}
          </span>
        </Link>

        <span className="hidden sm:inline text-[var(--border-strong)]" aria-hidden="true">·</span>

        <Link to="/create" className={linkClass}>
          <span className="font-medium text-[var(--ink-muted)]">{t('tools.savedAnalysesLabel')}</span>
          <span className="font-mono tabular-nums font-semibold text-[var(--ink-primary)]">
            {analyses.length}
          </span>
        </Link>

        {nextAction && onSelectTab && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onSelectTab(nextAction.tab)}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            className="ml-auto"
          >
            {nextAction.label}
          </Button>
        )}
      </div>

      {isEmptyProfile && (
        <Link
          to="/profile"
          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--ink-primary)] hover:border-[var(--semantic-warning)]/60 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <span className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-warning)]" aria-hidden="true" />
            <span className="truncate">{t('tools.emptyProfileHint')}</span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
