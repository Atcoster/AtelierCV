import * as React from 'react';
import { AlertTriangle, Award, Eye, EyeOff, RotateCcw, X } from 'lucide-react';
import { Button, Card, ErrorBanner, Input, Select, Textarea, useToast } from '@/components/ui';
import { useAuth } from '@/contexts/auth-context';
import { useI18n, type AppLocale } from '@/lib/i18n';
import type { JobAnalysis } from '@/types';
import { clearPracticedForScope, computePracticeEntryId, readPracticedSet, togglePracticedEntry } from './interview-practice-storage';
import { InterviewQuestionCard, InterviewTipsGrid } from './interview-question-card';
import { JobUrlImportBar, consumePastedHttpUrl } from './job-url-import-bar';
import { buildInterviewMarkdown, downloadMarkdown } from './markdown-export';
import { ResultHeaderBar, ScoreBar } from './tool-metrics-primitives';
import { resolveInitialInterviewTarget, runCareerToolRequest } from './tools-mutations';
import type { InterviewPrepResult, InterviewQuestionItem, ToolTone, ToolsStudioContext } from './types';

export interface InterviewToolPanelProps { context: ToolsStudioContext; outputLocale: AppLocale; tone: ToolTone }
type InterviewFilterMode = 'all' | 'unpracticed' | 'trap';

/** Panel 5: Interview Prep & STAR Story Coach with persistent non-PII practice mode. */
export function InterviewToolPanel({ context, outputLocale, tone }: InterviewToolPanelProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const { user, isDemo } = useAuth();
  const userId = user?.id ?? 'local';
  const profileId = context.activeProfileId ?? 'default';

  const [analysisId, setAnalysisId] = React.useState('');
  const [companyName, setCompanyName] = React.useState('');
  const [targetRole, setTargetRole] = React.useState('');
  const [jobDescription, setJobDescription] = React.useState('');
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [hideStar, setHideStar] = React.useState(false);
  const [filterMode, setFilterMode] = React.useState<InterviewFilterMode>('all');
  const [practicedIds, setPracticedIds] = React.useState<Set<string>>(() => readPracticedSet(isDemo, userId, profileId));
  const [resultState, setResultState] = React.useState<{ data: InterviewPrepResult; role: string; company: string } | null>(null);
  const [pendingUrl, setPendingUrl] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const prefilledRef = React.useRef(false);

  React.useEffect(() => { setPracticedIds(readPracticedSet(isDemo, userId, profileId)); }, [isDemo, userId, profileId]);
  React.useEffect(() => () => abortRef.current?.abort(), []);
  React.useEffect(() => {
    if (prefilledRef.current || targetRole.trim() || companyName.trim()) return;
    const initial = resolveInitialInterviewTarget(context.analyses, context.applications);
    if (!initial) return;
    prefilledRef.current = true;
    setAnalysisId(initial.analysisId);
    setCompanyName(initial.companyName);
    setTargetRole(initial.targetRole);
    if (initial.jobDescription) setJobDescription(initial.jobDescription);
  }, [companyName, context.analyses, context.applications, targetRole]);

  const handleSelectAnalysis = (id: string) => {
    setAnalysisId(id);
    const found = context.analyses.find((a) => a.id === id);
    if (found) { setCompanyName(found.companyName); setTargetRole(found.jobTitle); setJobDescription(found.rawDescription); }
  };

  const handleUrlImported = ({ analysis, blocked }: { analysis: JobAnalysis; blocked: boolean }) => {
    prefilledRef.current = true;
    setAnalysisId(analysis.id); setCompanyName(analysis.companyName); setTargetRole(analysis.jobTitle); setError(null);
    if (!blocked) setJobDescription(analysis.rawDescription);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (running) return;
    if (!targetRole.trim() && !analysisId && !jobDescription.trim()) { setError(t('tools.interviewRequiredError')); return; }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true); setError(null);
    try {
      const data = await runCareerToolRequest<InterviewPrepResult>(
        '/api/tools/interview-prep',
        {
          jobAnalysisId: analysisId || undefined, companyName: companyName.trim() || undefined,
          targetRole: targetRole.trim() || undefined, jobDescription: jobDescription.trim() || undefined,
          profileId: context.activeProfileId ?? undefined, locale: outputLocale, tone,
        },
        controller.signal,
        t('tools.interviewFailed'),
      );
      setResultState({ data, role: targetRole.trim(), company: companyName.trim() });
      pushToast({ title: t('tools.interviewToastTitle'), description: t('tools.interviewToastDesc'), tone: 'success' });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) setError(err instanceof Error ? err.message : t('tools.interviewFailed'));
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setRunning(false);
    }
  };

  const result = resultState?.data ?? null;
  const targetLabel = [resultState?.role, resultState?.company].filter(Boolean).join(' — ') || t('tools.toolInterview');
  const getEntryId = React.useCallback(
    (q: InterviewQuestionItem) => computePracticeEntryId(userId, profileId, resultState?.role ?? '', resultState?.company ?? '', q.question),
    [profileId, resultState?.company, resultState?.role, userId],
  );
  const doneCount = result ? result.questions.filter((q) => practicedIds.has(getEntryId(q))).length : 0;
  const totalCount = result?.questions.length ?? 0;
  const visibleQuestions = React.useMemo(() => {
    if (!result) return [];
    if (filterMode === 'trap') return result.questions.filter((q) => q.difficulty === 'trap');
    if (filterMode === 'unpracticed') return result.questions.filter((q) => !practicedIds.has(getEntryId(q)));
    return result.questions;
  }, [filterMode, getEntryId, practicedIds, result]);

  const handleTogglePracticed = (entryId: string) => {
    const nowPracticed = togglePracticedEntry(isDemo, entryId);
    setPracticedIds((prev) => { const next = new Set(prev); if (nowPracticed) next.add(entryId); else next.delete(entryId); return next; });
  };
  const handleResetPractice = () => { clearPracticedForScope(isDemo, userId, profileId); setPracticedIds(new Set()); };
  const categoryLabel = (cat: InterviewQuestionItem['category']) =>
    cat === 'technical' ? t('tools.interviewCategoryTechnical') : cat === 'behavioral' ? t('tools.interviewCategoryBehavioral') : t('tools.interviewCategoryCompany');

  return (
    <div className="space-y-4">
      <Card surface="tile" padding="sm" className="space-y-2.5">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">{t('tools.interviewTitle')}</h2>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('tools.interviewDesc')}</p>
        </div>
        <JobUrlImportBar context={context} pendingUrl={pendingUrl} onPendingUrlHandled={() => setPendingUrl(null)} onImported={handleUrlImported} />
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-2 items-end">
            {context.analyses.length > 0 && <Select label={t('tools.interviewSavedAnalysisLabel')} value={analysisId} onChange={(e) => handleSelectAnalysis(e.target.value)} options={[{ value: '', label: t('tools.interviewManualOption') }, ...context.analyses.map((a) => ({ value: a.id, label: `${a.companyName} — ${a.jobTitle}` }))]} />}
            <Input label={t('tools.interviewCompanyLabel')} placeholder={t('tools.interviewCompanyPlaceholder')} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            <Input label={t('tools.interviewRoleLabel')} placeholder={t('tools.interviewRolePlaceholder')} value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
            <div className="flex flex-wrap items-center gap-1.5">
              <Button type="submit" variant="primary" size="md" loading={running} leftIcon={<Award className="h-4 w-4" aria-hidden="true" />}>{running ? t('tools.interviewRunning') : t('tools.interviewSubmit')}</Button>
              {running && <Button type="button" variant="outline" size="md" onClick={() => abortRef.current?.abort()} leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}>{t('tools.cancelRun')}</Button>}
            </div>
          </div>
          <Textarea label={t('tools.interviewFocusLabel')} rows={2} placeholder={t('tools.interviewFocusPlaceholder')} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} onPaste={(e) => { const u = consumePastedHttpUrl(e); if (u) setPendingUrl(u); }} />
          <p className="sr-only" aria-live="polite">{running ? t('tools.interviewRunning') : ''}</p>
          {error && (
            <ErrorBanner
              message={error}
              onRetry={() => void handleSubmit()}
              retryLabel={t('common.retry')}
            />
          )}
        </form>
      </Card>

      {result && (
        <div className="space-y-3.5">
          {Boolean(result.factualWarnings?.length) && (
            <div className="rounded-xl border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] p-3 text-[12.5px] space-y-1">
              {result.factualWarnings?.map((w, i) => <p key={i} className="flex items-start gap-2"><AlertTriangle className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" /><span>{w}</span></p>)}
            </div>
          )}
          <Card surface="tray" padding="sm" className="space-y-2.5">
            <ResultHeaderBar
              modeLabel={result.mode === 'llm' ? t('common.verified') : t('editor.aiLocalEngine')} modeTone={result.mode === 'llm' ? 'accent' : 'neutral'}
              onCopy={() => void context.copyText(buildInterviewMarkdown(result, targetLabel), t('tools.interviewTitle'))}
              onExportMarkdown={() => downloadMarkdown(buildInterviewMarkdown(result, targetLabel), targetLabel, 'interview-prep')}
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <ScoreBar label={t('tools.interviewPracticeProgress', { done: doneCount, total: totalCount })} score={totalCount > 0 ? (doneCount / totalCount) * 100 : 0} tone={doneCount === totalCount && totalCount > 0 ? 'success' : 'accent'} className="flex-1 min-w-[180px]" />
              <div className="flex flex-wrap items-center gap-1">
                {(['all', 'unpracticed', 'trap'] as const).map((mode) => (
                  <Button key={mode} type="button" size="sm" variant={filterMode === mode ? 'primary' : 'outline'} onClick={() => setFilterMode(mode)}>
                    {t(mode === 'all' ? 'tools.interviewFilterAll' : mode === 'unpracticed' ? 'tools.interviewFilterUnpracticed' : 'tools.interviewFilterTrap')}
                  </Button>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setHideStar((v) => !v)} leftIcon={hideStar ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}>
                {hideStar ? t('tools.interviewShowStar') : t('tools.interviewHideStar')}
              </Button>
              <Button type="button" variant="ghost" size="sm" disabled={doneCount === 0} onClick={handleResetPractice} leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}>{t('common.reset')}</Button>
            </div>
          </Card>

          {visibleQuestions.map((q) => (
            <InterviewQuestionCard key={q.id} q={q} categoryLabel={categoryLabel(q.category)} practiced={practicedIds.has(getEntryId(q))} hideStar={hideStar} context={context} onTogglePracticed={() => handleTogglePracticed(getEntryId(q))} />
          ))}

          <InterviewTipsGrid questionsToAsk={result.questionsToAskInterviewer} gapDefenseTips={result.gapDefenseTips} />
        </div>
      )}
    </div>
  );
}
