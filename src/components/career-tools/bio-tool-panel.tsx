import * as React from 'react';
import { BioPresetBar, BioResultList } from './bio-preset-bar';
import { runCareerToolRequest } from './tools-mutations';
import { AlertTriangle, UserCheck, X } from 'lucide-react';
import { Button, Card, ErrorBanner, Input, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n, type AppLocale } from '@/lib/i18n';
import { buildBioMarkdown, downloadMarkdown } from './markdown-export';
import { ResultHeaderBar } from './tool-metrics-primitives';
import type { BioMetric, BioPerspective, ProfessionalBioResult, ToolTone, ToolsStudioContext } from './types';

export interface BioToolPanelProps { context: ToolsStudioContext; outputLocale: AppLocale; tone: ToolTone }
interface BioCardEntry { key: string; label: string; text: string; metric?: BioMetric }

/** Panel 2: Professional Bio Generator with perspective toggle, word/read-time metrics, and Markdown export. */
export function BioToolPanel({ context, outputLocale, tone }: BioToolPanelProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [bioContext, setBioContext] = React.useState('');
  const [perspective, setPerspective] = React.useState<BioPerspective>('third');
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [resultState, setResultState] = React.useState<{ data: ProfessionalBioResult; profileId: string | null } | null>(null);
  const [undoSummary, setUndoSummary] = React.useState<{ bioKey: string; previousSummary: string } | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const autoRanForProfileRef = React.useRef<string | null>(null);

  const runBioGeneration = React.useCallback(
    async (ctxValue: string, notify: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setRunning(true);
      setError(null);
      try {
        const json = await runCareerToolRequest<ProfessionalBioResult & { profileId?: string | null }>(
          '/api/tools/bio',
          {
            profileId: context.activeProfileId ?? undefined,
            locale: outputLocale,
            tone,
            perspective,
            context: ctxValue.trim() || t('tools.bioDefaultContext'),
          },
          controller.signal,
          t('tools.bioFailed'),
        );
        setResultState({ data: json, profileId: json.profileId ?? context.activeProfileId });
        setUndoSummary(null);
        if (notify) pushToast({ title: t('tools.bioToastTitle'), description: t('tools.bioToastDesc'), tone: 'success' });
      } catch (err) {
        if (!(err instanceof DOMException && err.name === 'AbortError')) setError(err instanceof Error ? err.message : t('tools.bioFailed'));
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setRunning(false);
      }
    },
    [context.activeProfileId, outputLocale, perspective, pushToast, t, tone],
  );

  React.useEffect(() => {
    const p = context.profile;
    if (!p || (p.workExperience.length === 0 && p.skills.length === 0)) return;
    const key = context.activeProfileId ?? 'default';
    if (autoRanForProfileRef.current === key) return;
    autoRanForProfileRef.current = key;
    void runBioGeneration(bioContext, false);
  }, [bioContext, context.activeProfileId, context.profile, runBioGeneration]);

  React.useEffect(() => {
    abortRef.current?.abort();
    setResultState(null);
    setError(null);
  }, [context.profileRevision]);

  React.useEffect(() => () => abortRef.current?.abort(), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!running) await runBioGeneration(bioContext, true);
  };

  const result = resultState?.data ?? null;
  const entries: BioCardEntry[] = result
    ? [
        ...(result.elevatorPitch
          ? [{ key: 'elevator', label: t('tools.bioElevatorLabel'), text: result.elevatorPitch, metric: result.metrics.elevatorPitch }]
          : []),
        { key: 'short', label: t('tools.bioShortLabel'), text: result.shortBio, metric: result.metrics.shortBio },
        { key: 'medium', label: t('tools.bioMediumLabel'), text: result.mediumBio, metric: result.metrics.mediumBio },
        { key: 'speaker', label: t('tools.bioSpeakerLabel'), text: result.speakerBio, metric: result.metrics.speakerBio },
      ].filter((item) => item.text.trim().length > 0)
    : [];

  return (
    <div className="space-y-4">
      <Card surface="tile" padding="sm" className="space-y-2.5">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">{t('tools.bioTitle')}</h2>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('tools.bioDesc')}</p>
        </div>

        <BioPresetBar
          activeContext={bioContext}
          disabled={running}
          onSelectPreset={(presetText) => {
            setBioContext(presetText);
            void runBioGeneration(presetText, true);
          }}
        />
        <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row lg:items-end gap-2">
          <div className="flex-1 min-w-0">
            <Input label={t('tools.bioAudienceLabel')} placeholder={t('tools.bioAudiencePlaceholder')} value={bioContext} onChange={(e) => setBioContext(e.target.value)} />
          </div>

          <div className="flex flex-col gap-1 shrink-0">
            <span className="text-[13px] font-medium text-[var(--ink-primary)]">{t('tools.perspectiveLabel')}</span>
            <div role="group" aria-label={t('tools.perspectiveLabel')} className="inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tray)] p-0.5 min-h-[44px] sm:min-h-[36px]">
              {([{ id: 'third', label: t('tools.perspectiveThird') }, { id: 'first', label: t('tools.perspectiveFirst') }] as const).map((opt) => {
                const active = perspective === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPerspective(opt.id)}
                    className={cn(
                      'rounded-md px-2.5 min-h-[40px] sm:min-h-[30px] text-[12.5px] font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
                      active
                        ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)] shadow-[var(--shadow-tile)] border border-[var(--border-hairline)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button type="submit" variant="primary" size="md" loading={running} leftIcon={<UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
              {running ? t('tools.bioRunning') : t('tools.bioSubmit')}
            </Button>
            {running && (
              <Button type="button" variant="outline" size="md" onClick={() => abortRef.current?.abort()} leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}>
                {t('tools.cancelRun')}
              </Button>
            )}
          </div>
        </form>
        <p className="sr-only" aria-live="polite">{running ? t('tools.bioRunning') : ''}</p>
        {error && <ErrorBanner message={error} onRetry={() => void runBioGeneration(bioContext, true)} retryLabel={t('common.retry')} />}
      </Card>

      {result && (
        <div className="space-y-3.5">
          {result.factualWarnings.length > 0 && (
            <div className="rounded-xl border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] p-3 text-[12.5px] space-y-1">
              {result.factualWarnings.map((w, i) => (
                <p key={i} className="flex items-start gap-2"><AlertTriangle className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" /><span>{w}</span></p>
              ))}
            </div>
          )}
          <ResultHeaderBar
            modeLabel={result.mode === 'llm' ? t('common.verified') : t('editor.aiLocalEngine')}
            modeTone={result.mode === 'llm' ? 'accent' : 'neutral'}
            onCopy={() => void context.copyText(entries.map((b) => `${b.label}\n${b.text}`).join('\n\n'), t('tools.bioTitle'))}
            onExportMarkdown={() => downloadMarkdown(buildBioMarkdown(result), 'professional-bios', 'bios')}
          />
          <BioResultList entries={entries} context={context} undoSummary={undoSummary} setUndoSummary={setUndoSummary} />
        </div>
      )}
    </div>
  );
}
