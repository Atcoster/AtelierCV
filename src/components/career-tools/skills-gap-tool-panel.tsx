import * as React from 'react';
import { Pencil, Target } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button, Card, ErrorBanner, Input, Select, Textarea, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AppLocale } from '@/lib/i18n/locales';
import { normalizeSkillCanonical } from '@/lib/profile-match-keys';
import type { JobAnalysis } from '@/types';
import { JobUrlImportBar, consumePastedHttpUrl, isStandaloneHttpUrl } from './job-url-import-bar';
import { SkillsGapEvidenceGrid, SkillsGapScoreSummaryCard } from './skills-gap-evidence-grid';
import { buildSkillsGapColumns, getMissingPartialSkills, runCareerToolRequest } from './tools-mutations';
import type { SkillsGapResult, ToolTone, ToolsStudioContext } from './types';

export function SkillsGapToolPanel({ context, outputLocale }: { context: ToolsStudioContext; outputLocale: AppLocale; tone: ToolTone }) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [analysisId, setAnalysisId] = React.useState('');
  const [targetRole, setTargetRole] = React.useState('');
  const [jobDescription, setJobDescription] = React.useState('');
  const [jdExpanded, setJdExpanded] = React.useState(true);
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [addingSkill, setAddingSkill] = React.useState<string | null>(null);
  const [addingAll, setAddingAll] = React.useState(false);
  const [resultState, setResultState] = React.useState<{ data: SkillsGapResult; profileId: string | null } | null>(null);
  const [pendingUrl, setPendingUrl] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const autoRanRef = React.useRef<string | null>(null);

  React.useEffect(() => () => abortRef.current?.abort(), []);

  const existingSkillKeys = React.useMemo(
    () => new Set((context.profile?.skills ?? []).map((s) => normalizeSkillCanonical(s.name).key)),
    [context.profile?.skills],
  );

  const runSkillsGap = React.useCallback(
    async (jd: string, role: string, notify: boolean) => {
      if (jd.trim().length < 20) {
        setError(t('tools.gapMinCharsError'));
        return;
      }
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setRunning(true);
      setError(null);
      try {
        const data = await runCareerToolRequest<SkillsGapResult & { profileId?: string | null }>(
          '/api/tools/skills-gap',
          { jobDescription: jd.trim(), targetRole: role.trim() || undefined, profileId: context.activeProfileId ?? undefined, locale: outputLocale },
          controller.signal,
          t('tools.gapFailed'),
        );
        setResultState({ data, profileId: data.profileId ?? context.activeProfileId });
        setJdExpanded(false);
        if (notify) pushToast({ title: t('tools.gapToastTitle'), tone: 'success' });
      } catch (err) {
        if (!(err instanceof DOMException && err.name === 'AbortError')) {
          setError(err instanceof Error ? err.message : t('tools.gapFailed'));
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setRunning(false);
      }
    },
    [context.activeProfileId, outputLocale, pushToast, t],
  );

  React.useEffect(() => {
    const first = context.analyses[0];
    if (!first || first.rawDescription.trim().length < 20) return;
    const key = `${context.activeProfileId ?? 'default'}:${first.id}`;
    if (autoRanRef.current === key) return;
    autoRanRef.current = key;
    setAnalysisId(first.id);
    setTargetRole(first.jobTitle);
    setJobDescription(first.rawDescription);
    setJdExpanded(false);
    void runSkillsGap(first.rawDescription, first.jobTitle, false);
  }, [context.activeProfileId, context.analyses, runSkillsGap]);

  const handleSelectAnalysis = (id: string) => {
    setAnalysisId(id);
    const found = context.analyses.find((a) => a.id === id);
    if (found) { setTargetRole(found.jobTitle); setJobDescription(found.rawDescription); setJdExpanded(false); }
    else setJdExpanded(true);
  };

  const handleUrlImported = ({ analysis, blocked }: { analysis: JobAnalysis; blocked: boolean }) => {
    autoRanRef.current = `${context.activeProfileId ?? 'default'}:${analysis.id}`;
    setAnalysisId(analysis.id);
    setTargetRole(analysis.jobTitle);
    setError(null);
    if (blocked) {
      setJdExpanded(true);
    } else {
      setJobDescription(analysis.rawDescription);
      setJdExpanded(false);
      void runSkillsGap(analysis.rawDescription, analysis.jobTitle, false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (running) return;
    if (isStandaloneHttpUrl(jobDescription)) { setPendingUrl(jobDescription.trim()); return; }
    await runSkillsGap(jobDescription, targetRole, true);
  };

  const handleAddSkill = async (skill: string) => {
    if (!resultState || resultState.profileId !== context.activeProfileId || addingSkill || addingAll) return;
    setAddingSkill(skill);
    try {
      const patched = await context.applyProfilePatch({ addSkills: [skill] });
      if (patched) pushToast({ title: t('tools.skillAddedToast'), description: skill, tone: 'success' });
    } finally { setAddingSkill(null); }
  };

  const result = resultState?.data ?? null;
  const canMutate = resultState?.profileId === context.activeProfileId;
  const columns = React.useMemo(() => buildSkillsGapColumns(result, t), [result, t]);
  const missingPartialSkills = React.useMemo(() => getMissingPartialSkills(columns, existingSkillKeys), [columns, existingSkillKeys]);

  const handleAddAllPartial = async () => {
    if (!canMutate || addingAll || missingPartialSkills.length === 0) return;
    setAddingAll(true);
    try {
      const patched = await context.applyProfilePatch({ addSkills: missingPartialSkills });
      if (patched) pushToast({ title: t('tools.gapAddedAllToast', { count: missingPartialSkills.length }), tone: 'success' });
    } finally { setAddingAll(false); }
  };

  const handleTailorCv = () => {
    const matchingCv = analysisId ? context.cvs.find((cv) => cv.jobAnalysisId === analysisId) : undefined;
    navigate(matchingCv ? `/editor/${matchingCv.id}` : '/create');
  };

  return (
    <div className="space-y-4">
      <Card surface="tile" padding="sm" className="space-y-2.5">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">{t('tools.gapTitle')}</h2>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('tools.gapDesc')}</p>
        </div>
        <JobUrlImportBar context={context} pendingUrl={pendingUrl} onPendingUrlHandled={() => setPendingUrl(null)} onImported={handleUrlImported} />
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div
            className={`grid grid-cols-1 gap-2.5 items-end ${
              context.analyses.length > 0
                ? 'md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]'
                : 'md:grid-cols-[minmax(0,1fr)_auto]'
            }`}
          >
            {context.analyses.length > 0 && (
              <Select label={t('tools.gapLoadSavedLabel')} value={analysisId} onChange={(e) => handleSelectAnalysis(e.target.value)} options={[{ value: '', label: t('tools.gapPasteCustomOption') }, ...context.analyses.map((a) => ({ value: a.id, label: `${a.companyName} — ${a.jobTitle}` }))]} />
            )}
            <Input label={t('tools.gapTargetRoleLabel')} placeholder={t('tools.gapTargetRolePlaceholder')} value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
            <div className="flex flex-wrap items-center gap-1.5">
              <Button type="submit" variant="primary" size="md" loading={running} leftIcon={<Target className="h-4 w-4" aria-hidden="true" />}>{running ? t('tools.gapRunning') : t('tools.gapSubmit')}</Button>
              {running && <Button type="button" variant="outline" size="md" onClick={() => abortRef.current?.abort()}>{t('tools.cancelRun')}</Button>}
            </div>
          </div>
          {jdExpanded ? (
            <Textarea label={t('tools.jobDescLabel')} rows={3} placeholder={t('tools.gapJobDescPlaceholder')} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} onPaste={(e) => { const u = consumePastedHttpUrl(e); if (u) setPendingUrl(u); }} />
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-1.5 min-h-[44px] sm:min-h-[36px]">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="text-[12px] font-medium text-[var(--ink-muted)] shrink-0">{t('tools.jobDescLabel')}:</span>
                <span className="min-w-0 truncate text-[12.5px] text-[var(--ink-secondary)]">{jobDescription.trim()}</span>
              </div>
              <Button type="button" variant="ghost" size="sm" aria-expanded={false} onClick={() => setJdExpanded(true)} leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}>{t('tools.gapEditJd')}</Button>
            </div>
          )}
          <span className="sr-only" aria-live="polite">{running ? t('tools.gapRunning') : ''}</span>
          {error && <ErrorBanner message={error} onRetry={() => void runSkillsGap(jobDescription, targetRole, true)} retryLabel={t('common.retry')} />}
        </form>
      </Card>

      {result && (
        <div className="space-y-3.5">
          <SkillsGapScoreSummaryCard result={result} canMutate={canMutate} missingPartialCount={missingPartialSkills.length} addingAll={addingAll} onAddAllPartial={() => void handleAddAllPartial()} onTailorCv={handleTailorCv} />
          <SkillsGapEvidenceGrid columns={columns} existingSkillKeys={existingSkillKeys} canMutate={canMutate} addingSkill={addingSkill} onAddSkill={(s) => void handleAddSkill(s)} />
          {result.actionPlan.length > 0 && (
            <Card surface="tray" padding="sm" className="space-y-1.5">
              <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">{t('tools.gapActionPlan')}</h3>
              <ol className="list-decimal pl-5 space-y-1 text-[13px] text-[var(--ink-secondary)]">{result.actionPlan.map((step, idx) => <li key={idx}>{step}</li>)}</ol>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
