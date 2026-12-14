import * as React from 'react';
import { ApplyUndoActions, LinkedInApplyComboButton, LinkedInKeywordsCard } from './linkedin-action-helpers';
import { runCareerToolRequest } from './tools-mutations';
import { AlertTriangle, CheckCircle2, Sparkles, X } from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, Input, useToast } from '@/components/ui';
import { useI18n, type AppLocale } from '@/lib/i18n';
import { buildLinkedInMarkdown, downloadMarkdown } from './markdown-export';
import { CharLimitBar, ResultHeaderBar, ScoreBar } from './tool-metrics-primitives';
import type { LinkedInOptimizationResult, ProfileQuickPatch, ToolTone, ToolsStudioContext } from './types';

export interface LinkedInToolPanelProps { context: ToolsStudioContext; outputLocale: AppLocale; tone: ToolTone }

interface UndoSlot { idx: number; previousValue: string }

/** Panel 1: LinkedIn Headline & About Optimizer with readiness audit and 1-click Profile Apply/Undo. */
export function LinkedInToolPanel({ context, outputLocale, tone }: LinkedInToolPanelProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [targetRole, setTargetRole] = React.useState('');
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [resultState, setResultState] = React.useState<{ data: LinkedInOptimizationResult; profileId: string | null } | null>(null);
  const [patching, setPatching] = React.useState(false);
  const [undoHeadline, setUndoHeadline] = React.useState<UndoSlot | null>(null);
  const [undoSummary, setUndoSummary] = React.useState<UndoSlot | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const autoRanForProfileRef = React.useRef<string | null>(null);

  const runLinkedIn = React.useCallback(
    async (roleValue: string, notify: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setRunning(true);
      setError(null);
      try {
        const json = await runCareerToolRequest<LinkedInOptimizationResult & { profileId?: string | null }>(
          '/api/tools/linkedin',
          { profileId: context.activeProfileId ?? undefined, locale: outputLocale, tone, targetRole: roleValue.trim() || undefined },
          controller.signal,
          t('tools.linkedinFailed'),
        );
        setResultState({ data: json, profileId: json.profileId ?? context.activeProfileId });
        setUndoHeadline(null);
        setUndoSummary(null);
        if (notify) pushToast({ title: t('tools.linkedinToastTitle'), description: t('tools.linkedinToastDesc'), tone: 'success' });
      } catch (err) {
        if (!(err instanceof DOMException && err.name === 'AbortError')) setError(err instanceof Error ? err.message : t('tools.linkedinFailed'));
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setRunning(false);
      }
    },
    [context.activeProfileId, outputLocale, pushToast, t, tone],
  );

  React.useEffect(() => {
    const p = context.profile;
    if (!p) return;
    const hint = context.analyses[0]?.jobTitle || p.headline || p.workExperience[0]?.role || '';
    if (!targetRole.trim() && hint) setTargetRole(hint);
    if (p.workExperience.length === 0 && p.skills.length === 0) return;
    const key = context.activeProfileId ?? 'default';
    if (autoRanForProfileRef.current === key) return;
    autoRanForProfileRef.current = key;
    void runLinkedIn(targetRole.trim() || hint, false);
  }, [context.activeProfileId, context.analyses, context.profile, runLinkedIn, targetRole]);

  React.useEffect(() => {
    abortRef.current?.abort();
    setResultState(null); setError(null); setUndoHeadline(null); setUndoSummary(null);
  }, [context.profileRevision]);
  React.useEffect(() => () => abortRef.current?.abort(), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!running) await runLinkedIn(targetRole, true);
  };

  const canMutateProfile = Boolean(resultState && resultState.profileId === context.activeProfileId);

  const mutateProfile = async (kind: 'headline' | 'summary', patch: ProfileQuickPatch, applyIdx: number | null) => {
    if (!canMutateProfile || patching) return;
    setPatching(true);
    const res = await context.applyProfilePatch(patch);
    setPatching(false);
    if (!res) return;
    const nextSlot = applyIdx !== null ? { idx: applyIdx, previousValue: kind === 'headline' ? res.previous.headline : res.previous.summary } : null;
    if (kind === 'headline') setUndoHeadline(nextSlot);
    else setUndoSummary(nextSlot);
    pushToast({ title: t(applyIdx !== null ? 'tools.appliedUndo' : 'tools.undoneToast'), tone: 'success' });
  };

  const result = resultState?.data ?? null;
  const auditScore = result?.profileAudit.score ?? 0;
  const auditTone = auditScore >= 80 ? 'success' : auditScore >= 50 ? 'warning' : 'danger';

  return (
    <div className="space-y-4">
      <Card surface="tile" padding="sm" className="space-y-2.5">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">{t('tools.linkedinTitle')}</h2>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('tools.linkedinDesc')}</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row sm:items-end gap-2">
          <div className="flex-1 min-w-0">
            <Input label={t('tools.linkedinTargetRoleLabel')} placeholder={t('tools.linkedinTargetRolePlaceholder')} value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button type="submit" variant="primary" size="md" loading={running} leftIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
              {running ? t('tools.linkedinRunning') : t('tools.linkedinSubmit')}
            </Button>
            {running && <Button type="button" variant="outline" size="md" onClick={() => abortRef.current?.abort()} leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}>{t('tools.cancelRun')}</Button>}
          </div>
        </form>
        <p className="sr-only" aria-live="polite">{running ? t('tools.linkedinRunning') : ''}</p>
        {error && <ErrorBanner message={error} onRetry={() => void runLinkedIn(targetRole, true)} retryLabel={t('common.retry')} />}
      </Card>

      {result && (
        <div className="space-y-3.5">
          {result.factualWarnings.length > 0 && (
            <div className="rounded-xl border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] p-3 text-[12.5px] space-y-1">
              {result.factualWarnings.map((w, i) => <p key={i} className="flex items-start gap-2"><AlertTriangle className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" /><span>{w}</span></p>)}
            </div>
          )}
          <Card surface="tray" padding="sm" className="space-y-2">
            <ScoreBar label={t('tools.linkedinReadiness')} score={auditScore} tone={auditTone} />
            <div className="flex flex-wrap gap-1.5">
              {result.profileAudit.checks.map((chk) => (
                <Badge key={chk.id} tone={chk.passed ? 'success' : 'warning'} title={chk.detail}>
                  {chk.passed ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
                  <span>{chk.label}</span>
                </Badge>
              ))}
            </div>
          </Card>
          <ResultHeaderBar
            modeLabel={result.mode === 'llm' ? t('common.verified') : t('editor.aiLocalEngine')}
            modeTone={result.mode === 'llm' ? 'accent' : 'neutral'}
            extraActions={<LinkedInApplyComboButton context={context} result={result} patching={patching} setPatching={setPatching} />}
            onCopy={() => void context.copyText([result.headlines[0]?.text, result.aboutVariations[0]?.text].filter(Boolean).join('\n\n'), t('tools.linkedinTitle'))}
            onExportMarkdown={() => downloadMarkdown(buildLinkedInMarkdown(result), 'linkedin-optimization', 'linkedin')}
          />
          {result.headlines.length > 0 && (
            <Card surface="tile" padding="sm" className="space-y-2">
              <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">{t('tools.linkedinTailoredHeadlines')}</h3>
              {result.headlines.map((item, idx) => (
                <div key={idx} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="neutral">{item.label}</Badge>
                    <ApplyUndoActions
                      applied={undoHeadline?.idx === idx} disabled={!canMutateProfile || patching} applyLabel={t('tools.applyHeadline')} copyLabel={t('tools.copyButton')}
                      onApply={() => void mutateProfile('headline', { headline: item.text }, idx)}
                      onUndo={() => undoHeadline && void mutateProfile('headline', { headline: undoHeadline.previousValue }, null)}
                      onCopy={() => void context.copyText(item.text, t('tools.headlineCopiedLabel', { label: item.label }))}
                    />
                  </div>
                  <p className="text-[13.5px] font-medium text-[var(--ink-primary)] select-text">{item.text}</p>
                  <CharLimitBar count={item.charCount} maxChars={item.maxChars} />
                </div>
              ))}
            </Card>
          )}
          {result.aboutVariations.map((item, idx) => (
            <Card key={idx} surface="tile" padding="sm" className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">{t('tools.linkedinAboutPrefix', { label: item.label })}</h3>
                <ApplyUndoActions
                  applied={undoSummary?.idx === idx} disabled={!canMutateProfile || patching} applyLabel={t('tools.applySummary')} copyLabel={t('tools.copyAboutButton')}
                  onApply={() => void mutateProfile('summary', { summary: item.text }, idx)}
                  onUndo={() => undoSummary && void mutateProfile('summary', { summary: undoSummary.previousValue }, null)}
                  onCopy={() => void context.copyText(item.text, t('tools.copiedLabel', { label: item.label }))}
                />
              </div>
              <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[var(--ink-secondary)] select-text">{item.text}</p>
              <CharLimitBar count={item.charCount} maxChars={item.maxChars} seeMoreAt={item.seeMoreCut} />
            </Card>
          ))}
          <LinkedInKeywordsCard result={result} context={context} />
        </div>
      )}
    </div>
  );
}
