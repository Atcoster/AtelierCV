import { RefreshCw, ShieldCheck, Sparkles, Wand2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Skeleton,
} from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  ATS_DISCLAIMER,
  type ATSReport,
  type CareerProfile,
  type CVDesignConfig,
  type JobAnalysis,
} from '@/types';
import { ATSChecksList } from './panels/ats-checks-list';
import { ATSEvidenceTable } from './panels/ats-evidence-table';
import type { ATSRequirementEvidence } from './panels/ats-helpers';
import { ATSMetricsCard } from './panels/ats-metrics-card';
import { ATSSummaryCard } from './panels/ats-summary-card';
import { ATSTargetJobCard } from './panels/ats-target-job-card';
import { useAtsAudit } from './panels/use-ats-audit';

export type { ATSRequirementEvidence };

export interface ATSPanelProps {
  cvId: string;
  report: ATSReport | null;
  liveScore?: number | null;
  profile: CareerProfile;
  jobAnalysis: JobAnalysis | null;
  onEnsureSaved?: () => Promise<boolean>;
  onReportUpdated: (nextReport: ATSReport) => void;
  onApplyProfilePatch?: (nextProfile: CareerProfile, nextDesign?: CVDesignConfig) => void;
  onJobAnalysisLinked?: (nextJob: JobAnalysis) => void;
  onOpenAssistantTab?: () => void;
}

/**
 * Sidebar panel for running and inspecting deterministic ATS & CV content readiness checks.
 */
export function ATSPanel({
  cvId,
  report,
  liveScore,
  profile,
  jobAnalysis,
  onEnsureSaved,
  onReportUpdated,
  onApplyProfilePatch,
  onJobAnalysisLinked,
  onOpenAssistantTab,
}: ATSPanelProps) {
  const { t } = useI18n();
  const audit = useAtsAudit({
    cvId,
    report,
    profile,
    jobAnalysis,
    onEnsureSaved,
    onReportUpdated,
    onApplyProfilePatch,
  });
  const displayScore = liveScore ?? report?.score ?? null;
  const delta = report && liveScore != null ? liveScore - report.score : 0;

  return (
    <div className="space-y-3">
      <Card surface="tile" padding="sm" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
            <h3 className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">
              {t('checker.title')}
            </h3>
          </div>
          {displayScore !== null && (
            <Badge
              tone={displayScore >= 80 ? 'success' : displayScore >= 60 ? 'warning' : 'danger'}
              className="tabular-nums shrink-0"
            >
              {displayScore}%{delta !== 0 ? ` (${delta > 0 ? `+${delta}` : delta})` : ''}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            loading={audit.loading}
            onClick={() => void audit.runCheck()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {audit.loading ? t('checker.runningAudit') : t('checker.runAudit')}
          </Button>
          {audit.safeFixableCount > 0 && onApplyProfilePatch && (
            <Button
              variant="secondary"
              size="sm"
              loading={audit.fixingId === 'all-safe'}
              disabled={audit.fixingId !== null}
              onClick={() => void audit.runAutoFix('all-safe', 'all-safe')}
              leftIcon={<Wand2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t('checker.autoFixSafeBtn', { count: audit.safeFixableCount })}
            </Button>
          )}
          {onOpenAssistantTab && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenAssistantTab}
              leftIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t('checker.fixInAssistant')}
            </Button>
          )}
        </div>

        <p className="text-[11px] leading-snug text-[var(--ink-muted)]">
          {report?.disclaimer && report.disclaimer !== ATS_DISCLAIMER
            ? report.disclaimer
            : t('checker.disclaimer')}
        </p>
      </Card>

      {onJobAnalysisLinked && (
        <ATSTargetJobCard
          cvId={cvId}
          profile={profile}
          jobAnalysis={jobAnalysis}
          onJobLinked={onJobAnalysisLinked}
        />
      )}

      {audit.error && (
        <ErrorBanner
          title={t('errors.generic')}
          message={audit.error}
          onRetry={() => void audit.runCheck()}
        />
      )}

      {audit.loading && (
        <Card surface="tile" padding="md" className="space-y-2.5">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-24 w-full" />
        </Card>
      )}

      {!audit.loading && !report && (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
          title={t('checker.noChecksTitle')}
          description={t('checker.noChecksDesc')}
          action={
            <Button variant="primary" size="sm" onClick={() => void audit.runCheck()}>
              {t('checker.runAudit')}
            </Button>
          }
        />
      )}

      {!audit.loading && report && (
        <div className="space-y-3.5">
          <ATSSummaryCard
            report={report}
            passedCount={audit.passedCount}
            totalCount={audit.totalCount}
            partialKeywords={audit.partialKeywords}
            strictMissingKeywords={audit.strictMissingKeywords}
          />
          {report.contentMetrics && <ATSMetricsCard metrics={report.contentMetrics} />}
          <ATSEvidenceTable rows={audit.evidenceRows} />
          <ATSChecksList
            totalChecksCount={report.checks.length}
            tier1Count={audit.tier1Checks.length}
            tier2Count={audit.tier2Checks.length}
            filteredChecks={audit.filteredChecks}
            tierFilter={audit.tierFilter}
            fixingId={audit.fixingId}
            onTierFilterChange={audit.setTierFilter}
            onAutoFixCheck={
              onApplyProfilePatch ? (checkId) => void audit.runAutoFix(checkId, [checkId]) : undefined
            }
            onOpenAssistantTab={onOpenAssistantTab}
          />
        </div>
      )}
    </div>
  );
}
