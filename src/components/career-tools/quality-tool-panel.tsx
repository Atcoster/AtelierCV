import * as React from 'react';
import { useNavigate } from 'react-router';
import { Skeleton, useToast } from '@/components/ui';
import { AUTO_FIXABLE_CHECK_IDS } from '@/lib/ai/career-tools/quality-fixer/types';
import { useI18n, type AppLocale } from '@/lib/i18n';
import { QualityChecksMatrix } from './quality-checks-matrix';
import { QualityFixSummaryBanner } from './quality-fix-summary-banner';
import { QualityScoreCard } from './quality-score-card';
import { QualityTargetBar } from './quality-target-bar';
import type { CvQualityAuditResult, InlineFieldFix, QualityFixApiResponse, ToolTone, ToolsStudioContext } from './types';

const AUTO_FIX_SET = new Set<string>(AUTO_FIXABLE_CHECK_IDS);

export function QualityToolPanel({ context, outputLocale, initialCvId }: { context: ToolsStudioContext; outputLocale: AppLocale; tone: ToolTone; initialCvId?: string }) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [selectedTarget, setSelectedTarget] = React.useState(() =>
    initialCvId && context.cvs.some((cv) => cv.id === initialCvId) ? initialCvId : (context.cvs[0]?.id ?? '__master__'),
  );
  const [selectedAnalysisId, setSelectedAnalysisId] = React.useState('');
  const [syncMaster, setSyncMaster] = React.useState(false);
  const [running, setRunning] = React.useState(false);
  const [fixingTarget, setFixingTarget] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<CvQualityAuditResult | null>(null);
  const [lastFix, setLastFix] = React.useState<QualityFixApiResponse | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const lastAutoKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (initialCvId && context.cvs.some((cv) => cv.id === initialCvId)) {
      setSelectedTarget(initialCvId);
    }
  }, [initialCvId, context.cvs]);

  const selectedCv = React.useMemo(
    () => (selectedTarget !== '__master__' ? context.cvs.find((cv) => cv.id === selectedTarget) ?? null : null),
    [context.cvs, selectedTarget],
  );
  const selectedCvId = selectedCv?.id ?? '';
  const targetLabel = selectedCv ? selectedCv.title : t('tools.qualityTargetMaster');
  const targetProfile = selectedCv ? selectedCv.profileSnapshot : context.profile;

  const runAudit = React.useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/tools/quality-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          cvId: selectedCvId || undefined,
          jobAnalysisId: selectedAnalysisId || undefined,
          profileId: context.activeProfileId ?? undefined,
          locale: outputLocale,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as CvQualityAuditResult & { error?: string };
      if (!res.ok) throw new Error(data.error || t('tools.qualityFailed'));
      setResult(data);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : t('tools.qualityFailed'));
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setRunning(false);
    }
  }, [selectedCvId, selectedAnalysisId, context.activeProfileId, outputLocale, t]);

  React.useEffect(() => () => abortRef.current?.abort(), []);

  React.useEffect(() => {
    const key = `${context.activeProfileId ?? 'none'}:${selectedCvId || '__master__'}:${selectedAnalysisId}:${outputLocale}`;
    if (lastAutoKeyRef.current === key) return;
    lastAutoKeyRef.current = key;
    setLastFix(null);
    void runAudit();
  }, [context.activeProfileId, selectedCvId, selectedAnalysisId, outputLocale, runAudit]);

  const executeFix = async (key: string, payload: { checkIds?: 'all-safe' | string[]; inlineFix?: InlineFieldFix }) => {
    if (fixingTarget) return;
    setFixingTarget(key);
    setError(null);
    try {
      const res = await context.applyQualityFix({
        cvId: selectedCvId || undefined,
        jobAnalysisId: selectedAnalysisId || undefined,
        locale: outputLocale,
        syncProfile: selectedCvId ? syncMaster : true,
        ...payload,
      });
      if (!res) return;
      setResult(res.audit);
      if (res.mode === 'restored') {
        setLastFix(null);
        pushToast({ title: t('tools.qualityUndoneToast'), tone: 'success' });
      } else if (res.changes.length === 0) {
        pushToast({ title: t('tools.qualityNoAutoFixes'), tone: 'info' });
      } else {
        setLastFix(res);
        pushToast({ title: t('tools.qualityScoreJump', { before: res.beforeScore, after: res.afterScore }), tone: 'success' });
      }
    } finally {
      setFixingTarget(null);
    }
  };

  const attentionChecks = result ? result.checks.filter((c) => c.status !== 'pass') : [];
  const autoFixableCount = attentionChecks.filter((c) => AUTO_FIX_SET.has(c.id)).length;
  const needsInputCount = attentionChecks.length - autoFixableCount;
  const summaryText = result
    ? `${targetLabel} — ${result.score}/100 (${t('tools.qualityGradeLabel')}: ${result.grade}), ${t('checker.passedSummary', { passed: result.passedChecks, total: result.totalChecks })}`
    : '';

  return (
    <div className="space-y-3.5">
      <QualityTargetBar
        cvs={context.cvs}
        analyses={context.analyses}
        selectedCvId={selectedCvId}
        selectedAnalysisId={selectedAnalysisId}
        syncMaster={syncMaster}
        running={running}
        error={error}
        onChangeCv={setSelectedTarget}
        onChangeAnalysis={setSelectedAnalysisId}
        onChangeSyncMaster={setSyncMaster}
        onReaudit={() => void runAudit()}
        onOpenEditor={() => navigate(`/editor/${selectedCvId}`)}
      />

      {running && !result && <Skeleton className="h-44 w-full" rounded="lg" />}

      {lastFix && lastFix.changes.length > 0 && (
        <QualityFixSummaryBanner
          beforeScore={lastFix.beforeScore}
          afterScore={lastFix.afterScore}
          changes={lastFix.changes}
          undoing={fixingTarget === 'undo'}
          onUndo={() => void executeFix('undo', { inlineFix: { kind: 'restore', previousProfile: lastFix.previousProfile, previousDesignConfig: lastFix.previousDesignConfig } })}
        />
      )}

      {result && (
        <div className="space-y-3">
          <QualityScoreCard
            result={result}
            targetLabel={targetLabel}
            autoFixableCount={autoFixableCount}
            needsInputCount={needsInputCount}
            fixingTarget={fixingTarget}
            onCopySummary={() => void context.copyText(summaryText, t('tools.qualityTitle'))}
            onAutoFixAll={() => void executeFix('all-safe', { checkIds: 'all-safe' })}
          />

          <QualityChecksMatrix
            checks={result.checks}
            weakVerbFindings={result.weakVerbFindings}
            strengths={result.strengths}
            recommendations={result.recommendations}
            missingKeywords={result.missingKeywords}
            targetProfile={targetProfile}
            fixingTarget={fixingTarget}
            onFixCheck={(id) => void executeFix(id, { checkIds: [id] })}
            onInlineFix={(fix) => executeFix('inline', { inlineFix: fix })}
          />
        </div>
      )}
    </div>
  );
}
