import * as React from 'react';
import { AlertTriangle, ChevronDown, ClipboardCopy, Send, X } from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, Input, Select, Textarea, useToast } from '@/components/ui';
import { useI18n, type AppLocale } from '@/lib/i18n';
import { buildOutreachMarkdown, downloadMarkdown } from './markdown-export';
import { OutreachActionBar, OutreachSecondaryCards, pickPriorityApplication, resolveScenarioForStatus } from './outreach-action-bar';
import { ResultHeaderBar, StatPill } from './tool-metrics-primitives';
import type { OutreachKitResult, OutreachScenario, ToolTone, ToolsStudioContext } from './types';

export interface OutreachToolPanelProps { context: ToolsStudioContext; outputLocale: AppLocale; tone: ToolTone }

/** Panel 6: Recruiter Outreach & Negotiation Kit with non-PII application pre-fill. */
export function OutreachToolPanel({ context, outputLocale, tone }: OutreachToolPanelProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [scenario, setScenario] = React.useState<OutreachScenario>('recruiter-outreach');
  const [applicationId, setApplicationId] = React.useState('');
  const [companyName, setCompanyName] = React.useState('');
  const [targetRole, setTargetRole] = React.useState('');
  const [recipientName, setRecipientName] = React.useState('');
  const [currentOffer, setCurrentOffer] = React.useState('');
  const [targetComp, setTargetComp] = React.useState('');
  const [contextNotes, setContextNotes] = React.useState('');
  const [notesOpen, setNotesOpen] = React.useState(false);
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<OutreachKitResult | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const autoMatchedRef = React.useRef(false);

  React.useEffect(() => () => abortRef.current?.abort(), []);
  React.useEffect(() => {
    if (autoMatchedRef.current || applicationId) return;
    const app = pickPriorityApplication(context.applications);
    if (!app) return;
    autoMatchedRef.current = true;
    setApplicationId(app.id);
    setCompanyName(app.companyName);
    setTargetRole(app.roleTitle);
    setRecipientName(app.recruiterName);
    setScenario(resolveScenarioForStatus(app.status));
  }, [applicationId, context.applications]);

  const handleSelectApp = (id: string) => {
    setApplicationId(id);
    const found = context.applications.find((app) => app.id === id);
    if (!found) return;
    setCompanyName(found.companyName); setTargetRole(found.roleTitle); setRecipientName(found.recruiterName);
    setScenario(resolveScenarioForStatus(found.status));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (running) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true); setError(null);
    const isNeg = scenario === 'offer-negotiation';
    try {
      const res = await fetch('/api/tools/outreach', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({
          scenario, tone, applicationId: applicationId || undefined,
          companyName: companyName.trim() || undefined, targetRole: targetRole.trim() || undefined,
          recipientName: recipientName.trim() || undefined,
          currentOffer: isNeg ? currentOffer.trim() || undefined : undefined,
          targetComp: isNeg ? targetComp.trim() || undefined : undefined,
          contextNotes: contextNotes.trim() || undefined,
          profileId: context.activeProfileId ?? undefined, locale: outputLocale,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as OutreachKitResult & { error?: string };
      if (!res.ok) throw new Error(data.error || t('errors.generic'));
      setResult(data);
      pushToast({ title: t('tools.outreachTitle'), description: t('common.done'), tone: 'success' });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) setError(err instanceof Error ? err.message : t('errors.generic'));
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setRunning(false);
    }
  };

  const selectedApp = React.useMemo(
    () => (applicationId ? context.applications.find((app) => app.id === applicationId) ?? null : null),
    [applicationId, context.applications],
  );
  const primaryCopy = result ? [result.subjectLine, result.primaryMessage.text].filter(Boolean).join('\n\n') : '';
  const exportBase = [targetRole.trim(), companyName.trim()].filter(Boolean).join(' — ') || t('tools.toolOutreach');

  return (
    <div className="space-y-4">
      <Card surface="tile" padding="sm" className="space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">{t('tools.outreachTitle')}</h2>
            <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('tools.outreachDesc')}</p>
          </div>
          {selectedApp && (
            <Badge tone="info">{t('tools.outreachAutoScenarioHint', { company: selectedApp.companyName, status: selectedApp.status })}</Badge>
          )}
        </div>
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2 items-end">
            <Select label={t('tools.outreachScenarioLabel')} value={scenario} onChange={(e) => setScenario(e.target.value as OutreachScenario)} options={[
              { value: 'recruiter-outreach', label: t('tools.outreachScenarioRecruiter') },
              { value: 'interview-followup', label: t('tools.outreachScenarioFollowup') },
              { value: 'offer-negotiation', label: t('tools.outreachScenarioNegotiation') },
            ]} />
            {context.applications.length > 0 && (
              <Select label={t('tools.outreachAppOptional')} value={applicationId} onChange={(e) => handleSelectApp(e.target.value)} options={[{ value: '', label: t('tools.outreachAppNone') }, ...context.applications.map((a) => ({ value: a.id, label: `${a.companyName} — ${a.roleTitle}` }))]} />
            )}
            <div className="flex flex-wrap items-center gap-1.5">
              <Button type="submit" variant="primary" size="md" loading={running} leftIcon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}>{running ? t('tools.running') : t('tools.outreachSubmit')}</Button>
              {running && <Button type="button" variant="outline" size="md" onClick={() => abortRef.current?.abort()} leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}>{t('tools.cancelRun')}</Button>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Input label={t('tools.interviewCompanyLabel')} placeholder={t('tools.interviewCompanyPlaceholder')} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            <Input label={t('tools.interviewRoleLabel')} placeholder={t('tools.interviewRolePlaceholder')} value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
            <Input label={t('tools.outreachRecipientLabel')} placeholder={t('tools.outreachRecipientPlaceholder')} value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
          </div>

          {scenario === 'offer-negotiation' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input label={t('tools.outreachCurrentOffer')} placeholder={t('tools.outreachCurrentOfferPlaceholder')} value={currentOffer} onChange={(e) => setCurrentOffer(e.target.value)} />
              <Input label={t('tools.outreachTargetComp')} placeholder={t('tools.outreachTargetCompPlaceholder')} value={targetComp} onChange={(e) => setTargetComp(e.target.value)} />
            </div>
          )}

          <div>
            <Button type="button" variant="ghost" size="sm" aria-expanded={notesOpen} onClick={() => setNotesOpen((v) => !v)} rightIcon={<ChevronDown className={`h-3.5 w-3.5 transition-transform duration-150 ${notesOpen ? 'rotate-180' : ''}`} aria-hidden="true" />}>
              {t('tools.outreachNotesToggle')}
            </Button>
            {notesOpen && <div className="mt-1.5"><Textarea label={t('tools.outreachNotesLabel')} rows={2} placeholder={t('tools.outreachNotesPlaceholder')} value={contextNotes} onChange={(e) => setContextNotes(e.target.value)} /></div>}
          </div>
          <p className="sr-only" aria-live="polite">{running ? t('tools.running') : ''}</p>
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
          {result.factualWarnings.length > 0 && (
            <div className="rounded-xl border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] p-3 text-[12.5px] space-y-1">
              {result.factualWarnings.map((w, i) => <p key={i} className="flex items-start gap-2"><AlertTriangle className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" /><span>{w}</span></p>)}
            </div>
          )}
          <ResultHeaderBar
            modeLabel={result.mode === 'llm' ? t('common.verified') : t('editor.aiLocalEngine')} modeTone={result.mode === 'llm' ? 'accent' : 'neutral'}
            extraActions={<OutreachActionBar context={context} result={result} scenario={scenario} applicationId={applicationId} selectedApp={selectedApp} targetRole={targetRole} companyName={companyName} />}
            onCopy={() => void context.copyText(primaryCopy, t('tools.outreachTitle'))}
            onExportMarkdown={() => downloadMarkdown(buildOutreachMarkdown(result, exportBase), exportBase, 'outreach-kit')}
          />
          <Card surface="tile" padding="sm" className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {result.subjectLine && <h3 className="text-[14px] font-semibold text-[var(--ink-primary)] truncate select-text">{result.subjectLine}</h3>}
                <StatPill label={t('tools.wordsCount', { count: result.primaryMessage.wordCount })} value={t('profile.charCount', { count: result.primaryMessage.charCount })} className="px-2 py-0.5" />
              </div>
              <Button variant="outline" size="sm" onClick={() => void context.copyText(primaryCopy, t('tools.outreachTitle'))} leftIcon={<ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />}>{t('tools.copyButton')}</Button>
            </div>
            <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[var(--ink-secondary)] select-text">{result.primaryMessage.text}</p>
          </Card>

          <OutreachSecondaryCards result={result} context={context} />
        </div>
      )}
    </div>
  );
}
