import * as React from 'react';
import { useToast } from '@/components/ui';
import { AUTO_FIXABLE_CHECK_IDS } from '@/lib/ai/career-tools/quality-fixer/types';
import { useI18n } from '@/lib/i18n';
import type { ATSCheckItem, ATSReport, CareerProfile, CVDesignConfig, JobAnalysis } from '@/types';
import {
  deriveEvidenceRows,
  partitionMissingKeywords,
  type ATSRequirementEvidence,
  type CheckFilter,
} from './ats-helpers';

const AUTO_FIX_SET = new Set<string>(AUTO_FIXABLE_CHECK_IDS);

export interface UseAtsAuditParams {
  cvId: string;
  report: ATSReport | null;
  profile: CareerProfile;
  jobAnalysis: JobAnalysis | null;
  onEnsureSaved?: () => Promise<boolean>;
  onReportUpdated: (nextReport: ATSReport) => void;
  onApplyProfilePatch?: (nextProfile: CareerProfile, nextDesign?: CVDesignConfig) => void;
}

/**
 * State and derivation hook for running, filtering, and auto-fixing the ATS & content audit.
 */
export function useAtsAudit({
  cvId,
  report,
  profile,
  jobAnalysis,
  onEnsureSaved,
  onReportUpdated,
  onApplyProfilePatch,
}: UseAtsAuditParams) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();
  const [loading, setLoading] = React.useState(false);
  const [fixingId, setFixingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [serverMatrix, setServerMatrix] =
    React.useState<ATSRequirementEvidence[] | null>(null);
  const [tierFilter, setTierFilter] = React.useState<CheckFilter>('all');

  React.useEffect(() => {
    setServerMatrix(null);
  }, [cvId]);

  const runCheck = async () => {
    setLoading(true);
    setError(null);
    try {
      if (onEnsureSaved && !(await onEnsureSaved())) {
        throw new Error(t('errors.saveFailed'));
      }
      const res = await fetch(`/api/cvs/${cvId}/ats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobAnalysisId: jobAnalysis?.id ?? null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        report?: ATSReport;
        requirementMatrix?: ATSRequirementEvidence[];
      };
      if (!res.ok || !data.report) {
        throw new Error(data.error || t('errors.generic'));
      }
      if (Array.isArray(data.requirementMatrix)) {
        setServerMatrix(data.requirementMatrix);
      }
      onReportUpdated(data.report);
      pushToast({
        tone: 'success',
        title: t('checker.title'),
        description: `${t('checker.overallScore')}: ${data.report.score}%`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'));
    } finally {
      setLoading(false);
    }
  };

  const runAutoFix = async (key: string, checkIds: 'all-safe' | string[]) => {
    if (fixingId || !onApplyProfilePatch) return;
    setFixingId(key);
    setError(null);
    try {
      if (onEnsureSaved && !(await onEnsureSaved())) throw new Error(t('errors.saveFailed'));
      const res = await fetch('/api/tools/quality-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cvId, checkIds, locale, jobAnalysisId: jobAnalysis?.id }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        updatedProfile?: CareerProfile;
        updatedDesignConfig?: CVDesignConfig;
        beforeScore?: number;
        afterScore?: number;
        changes?: unknown[];
        report?: ATSReport;
      };
      if (!res.ok || !data.updatedProfile) throw new Error(data.error || t('errors.generic'));
      onApplyProfilePatch(data.updatedProfile, data.updatedDesignConfig);
      if (data.report) onReportUpdated(data.report);
      const count = data.changes?.length ?? 0;
      pushToast({
        tone: count > 0 ? 'success' : 'info',
        title: count > 0 ? t('checker.autoFixAppliedTitle', { before: data.beforeScore ?? 0, after: data.afterScore ?? 0 }) : t('checker.autoFixNoneTitle'),
        description: count > 0 ? t('checker.autoFixAppliedDesc', { count }) : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'));
    } finally {
      setFixingId(null);
    }
  };

  const evidenceRows = React.useMemo(
    () => deriveEvidenceRows(serverMatrix, jobAnalysis, profile),
    [serverMatrix, jobAnalysis, profile],
  );

  const { partialKeywords, strictMissingKeywords } = React.useMemo(
    () => partitionMissingKeywords(report, profile),
    [report, profile],
  );

  const { tier1Checks, tier2Checks, filteredChecks, passedCount, totalCount, safeFixableCount } =
    React.useMemo(() => {
      const all = report?.checks ?? [];
      const t1 = all.filter((c) => (c.tier ?? 'ats') === 'ats');
      const t2 = all.filter((c) => c.tier === 'content');
      const filtered: ATSCheckItem[] =
        tierFilter === 'ats' ? t1 : tierFilter === 'content' ? t2 : all;
      const passed =
        report?.contentMetrics?.passedChecks ??
        all.filter((c) => c.status === 'pass').length;
      const total = report?.contentMetrics?.totalChecks ?? all.length;
      const fixable = all.filter((c) => c.status !== 'pass' && AUTO_FIX_SET.has(c.id)).length;
      return {
        tier1Checks: t1,
        tier2Checks: t2,
        filteredChecks: filtered,
        passedCount: passed,
        totalCount: total,
        safeFixableCount: fixable,
      };
    }, [report, tierFilter]);

  return {
    loading,
    fixingId,
    error,
    tierFilter,
    setTierFilter,
    runCheck,
    runAutoFix,
    evidenceRows,
    partialKeywords,
    strictMissingKeywords,
    tier1Checks,
    tier2Checks,
    filteredChecks,
    passedCount,
    totalCount,
    safeFixableCount,
  };
}
