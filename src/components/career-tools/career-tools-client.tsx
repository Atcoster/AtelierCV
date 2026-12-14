import * as React from 'react';
import { FileSearch, Globe, Linkedin, MessageSquareText, Send, SlidersHorizontal, Target, UserCheck } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { SectionTabBar } from '@/components/layout';
import { ErrorBanner, Skeleton, Tabs, type TabItem } from '@/components/ui';
import { LOCALE_META, SUPPORTED_LOCALES, useI18n, type AppLocale } from '@/lib/i18n';
import { BioToolPanel } from './bio-tool-panel';
import { CareerReadinessStrip } from './career-readiness-strip';
import { InterviewToolPanel } from './interview-tool-panel';
import { LinkedInToolPanel } from './linkedin-tool-panel';
import { OutreachToolPanel } from './outreach-tool-panel';
import { QualityToolPanel } from './quality-tool-panel';
import { SkillsGapToolPanel } from './skills-gap-tool-panel';
import type { ToolTabId, ToolTone } from './types';
import { useCareerToolsContext } from './use-career-tools-context';

const VALID_TABS = new Set<ToolTabId>(['quality-check', 'linkedin', 'bio', 'skills-gap', 'interview-prep', 'outreach']);
const WRITING_TABS = new Set<ToolTabId>(['linkedin', 'bio', 'interview-prep', 'outreach']);
const resolveTabParam = (raw: string | null): ToolTabId => (raw && VALID_TABS.has(raw as ToolTabId) ? (raw as ToolTabId) : 'quality-check');

const SELECT_WRAP_CLS = 'inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2.5 min-h-[44px] sm:min-h-[32px] text-[12px] font-medium text-[var(--ink-secondary)]';
const SELECT_CLS = 'bg-transparent text-[16px] sm:text-[12px] font-semibold text-[var(--ink-primary)] focus:outline-none cursor-pointer pr-0.5';

/** Career Tools Studio shell: compact controls, readiness strip, 6-tool tabs, and preserved tab state. */
export function CareerToolsClient() {
  const { locale, t } = useI18n();
  const context = useCareerToolsContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = resolveTabParam(searchParams.get('tab'));
  const [activeTab, setActiveTab] = React.useState<ToolTabId>(initialTab);
  const [visitedTabs, setVisitedTabs] = React.useState<Set<ToolTabId>>(() => new Set([initialTab]));
  const [outputLocale, setOutputLocale] = React.useState<AppLocale>(locale);
  const [tone, setTone] = React.useState<ToolTone>('balanced');
  const activeTabRef = React.useRef(activeTab);
  activeTabRef.current = activeTab;

  const queryTab = searchParams.get('tab');
  const queryCvId = searchParams.get('cvId')?.trim() || undefined;
  React.useEffect(() => {
    if (!queryTab) return;
    const next = resolveTabParam(queryTab);
    setActiveTab(next);
    setVisitedTabs((prev) => (prev.has(next) ? prev : new Set(prev).add(next)));
  }, [queryTab]);

  React.useEffect(() => {
    setVisitedTabs(new Set([activeTabRef.current]));
  }, [context.profileRevision]);

  const handleTabChange = (nextId: string) => {
    const next = resolveTabParam(nextId);
    setActiveTab(next);
    setVisitedTabs((prev) => (prev.has(next) ? prev : new Set(prev).add(next)));
    setSearchParams((prev) => { const u = new URLSearchParams(prev); u.set('tab', next); return u; }, { replace: true });
  };

  const toolTabs = React.useMemo<TabItem[]>(
    () => [
      { id: 'quality-check', label: t('tools.tabQuality'), icon: <FileSearch className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: 'linkedin', label: t('tools.tabLinkedin'), icon: <Linkedin className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: 'bio', label: t('tools.tabBio'), icon: <UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: 'skills-gap', label: t('tools.tabSkillsGap'), icon: <Target className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: 'interview-prep', label: t('tools.tabInterview'), icon: <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" /> },
      { id: 'outreach', label: t('tools.tabOutreach'), icon: <Send className="h-3.5 w-3.5" aria-hidden="true" /> },
    ],
    [t],
  );

  const renderPanel = (tabId: ToolTabId) => {
    const props = { context, outputLocale, tone };
    if (tabId === 'linkedin') return <LinkedInToolPanel {...props} />;
    if (tabId === 'bio') return <BioToolPanel {...props} />;
    if (tabId === 'skills-gap') return <SkillsGapToolPanel {...props} />;
    if (tabId === 'quality-check') return <QualityToolPanel {...props} initialCvId={queryCvId} />;
    if (tabId === 'interview-prep') return <InterviewToolPanel {...props} />;
    return <OutreachToolPanel {...props} />;
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <h1 className="font-display text-[22px] sm:text-[24px] font-semibold tracking-tight text-[var(--ink-primary)]">
          {t('nav.applications')}
        </h1>
        <SectionTabBar
          ariaLabel={t('applications.sectionTabsAria')}
          items={[
            { id: 'board', label: t('applications.tabBoard'), to: '/applications', active: false },
            { id: 'tools', label: t('applications.tabTools'), to: '/tools', active: true },
          ]}
        />
      </div>

      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3 border-b border-[var(--border-hairline)]">
        <div className="min-w-0">
          <h2 className="font-display text-[19px] sm:text-[20px] font-semibold tracking-tight text-[var(--ink-primary)] leading-tight">{t('tools.title')}</h2>
          <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5">{t('tools.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className={SELECT_WRAP_CLS}>
            <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
            <span className="sr-only">{t('tools.outputLanguage')}</span>
            <select aria-label={t('tools.outputLanguage')} value={outputLocale} onChange={(e) => setOutputLocale(e.target.value as AppLocale)} className={SELECT_CLS}>
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc} value={loc} className="bg-[var(--bg-elevated)] text-[var(--ink-primary)]">{LOCALE_META[loc].code} · {LOCALE_META[loc].nativeName}</option>
              ))}
            </select>
          </label>
          {WRITING_TABS.has(activeTab) && (
            <label className={SELECT_WRAP_CLS}>
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
              <span className="sr-only">{t('coverLetters.toneLabel')}</span>
              <select aria-label={t('coverLetters.toneLabel')} value={tone} onChange={(e) => setTone(e.target.value as ToolTone)} className={SELECT_CLS}>
                <option value="balanced" className="bg-[var(--bg-elevated)] text-[var(--ink-primary)]">{t('tools.toneBalanced')}</option>
                <option value="executive" className="bg-[var(--bg-elevated)] text-[var(--ink-primary)]">{t('tools.toneExecutive')}</option>
                <option value="direct" className="bg-[var(--bg-elevated)] text-[var(--ink-primary)]">{t('tools.toneDirect')}</option>
              </select>
            </label>
          )}
        </div>
      </header>

      {context.loading ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" rounded="lg" />
          <Skeleton className="h-10 w-full max-w-2xl" rounded="lg" />
          <Skeleton className="h-56 w-full" rounded="lg" />
        </div>
      ) : context.error ? (
        <ErrorBanner title={t('tools.loadErrorTitle')} message={context.error} onRetry={() => void context.reload()} />
      ) : (
        <>
          <CareerReadinessStrip context={context} onSelectTab={handleTabChange} />
          <Tabs scrollable idPrefix="career-tools" items={toolTabs} value={activeTab} onChange={handleTabChange} ariaLabel={t('tools.title')} />
          <div key={context.profileRevision}>
            {toolTabs.map((tab) => {
              const tabId = tab.id as ToolTabId;
              if (!visitedTabs.has(tabId)) return null;
              return (
                <div key={tabId} role="tabpanel" id={`career-tools-panel-${tabId}`} aria-labelledby={`career-tools-tab-${tabId}`} className={activeTab === tabId ? undefined : 'hidden'}>
                  {renderPanel(tabId)}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
