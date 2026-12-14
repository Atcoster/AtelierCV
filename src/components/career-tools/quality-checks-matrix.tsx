import * as React from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, WandSparkles, XCircle } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { AUTO_FIXABLE_CHECK_IDS } from '@/lib/ai/career-tools/quality-fixer/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { ATSCheckItem, CareerProfile } from '@/types';
import { QualityFixInlineCard } from './quality-fix-inline-card';
import type { CvQualityAuditResult, InlineFieldFix } from './types';

interface QualityChecksMatrixProps {
  checks: ATSCheckItem[];
  weakVerbFindings: CvQualityAuditResult['weakVerbFindings'];
  strengths: string[];
  recommendations: string[];
  missingKeywords: string[];
  targetProfile: CareerProfile | null;
  fixingTarget: string | null;
  onFixCheck: (checkId: string) => void;
  onInlineFix: (fix: InlineFieldFix) => Promise<void>;
}

type TierFilter = 'all' | 'ats' | 'content';

const AUTO_FIX_SET = new Set<string>(AUTO_FIXABLE_CHECK_IDS);

const CATEGORY_KEYS: Record<ATSCheckItem['category'], string> = {
  keywords: 'checker.categoryKeywords', structure: 'checker.categoryStructure',
  readability: 'checker.categoryReadability', completeness: 'checker.categoryCompleteness',
  formatting: 'checker.categoryFormatting', impact: 'checker.categoryImpact',
  style: 'checker.categoryStyle', brevity: 'checker.categoryBrevity',
};

export function QualityChecksMatrix({
  checks,
  weakVerbFindings,
  strengths,
  recommendations,
  missingKeywords,
  targetProfile,
  fixingTarget,
  onFixCheck,
  onInlineFix,
}: QualityChecksMatrixProps) {
  const { t } = useI18n();
  const [tierFilter, setTierFilter] = React.useState<TierFilter>('all');
  const [categoryFilter, setCategoryFilter] = React.useState<ATSCheckItem['category'] | 'all'>('all');

  const { tier1Count, tier2Count, categoryCounts } = React.useMemo(() => {
    let t1 = 0;
    let t2 = 0;
    const map = new Map<ATSCheckItem['category'], { pass: number; total: number }>();
    for (const c of checks) {
      if ((c.tier ?? 'ats') === 'ats') t1 += 1;
      else t2 += 1;
      const entry = map.get(c.category) ?? { pass: 0, total: 0 };
      entry.total += 1;
      if (c.status === 'pass') entry.pass += 1;
      map.set(c.category, entry);
    }
    return { tier1Count: t1, tier2Count: t2, categoryCounts: Array.from(map.entries()) };
  }, [checks]);

  const { attentionChecks, passedChecks } = React.useMemo(() => {
    const filtered = checks.filter((c) => (tierFilter === 'all' || (c.tier ?? 'ats') === tierFilter) && (categoryFilter === 'all' || c.category === categoryFilter));
    const attention = filtered.filter((c) => c.status !== 'pass').sort((a, b) => (a.status === b.status ? 0 : a.status === 'fail' ? -1 : 1));
    return { attentionChecks: attention, passedChecks: filtered.filter((c) => c.status === 'pass') };
  }, [checks, tierFilter, categoryFilter]);

  return (
    <Card surface="tile" padding="sm" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label={t('checker.checksTitle')} className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-1">
          {([
            { id: 'all', label: t('checker.filterAll', { count: checks.length }) },
            { id: 'ats', label: t('checker.filterTier1', { count: tier1Count }) },
            { id: 'content', label: t('checker.filterTier2', { count: tier2Count }) },
          ] as const).map((tab) => (
            <button
              key={tab.id} type="button" role="tab" aria-selected={tierFilter === tab.id} onClick={() => setTierFilter(tab.id)}
              className={cn(
                'rounded-md px-2.5 min-h-[44px] sm:min-h-[30px] text-[12px] font-semibold tabular-nums transition-colors duration-150',
                tierFilter === tab.id ? 'bg-[var(--bg-tile)] text-[var(--accent-fg)] border border-[var(--border-hairline)] shadow-[var(--shadow-tile)]' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {categoryCounts.map(([cat, stats]) => (
            <button
              key={cat} type="button" aria-pressed={categoryFilter === cat} onClick={() => setCategoryFilter((prev) => (prev === cat ? 'all' : cat))}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 min-h-[44px] sm:min-h-[28px] text-[11.5px] font-medium tabular-nums transition-colors duration-150',
                categoryFilter === cat ? 'bg-[var(--accent-tint)] border-[var(--accent)]/35 text-[var(--accent-fg)]' : 'bg-[var(--bg-tray)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              )}
            >
              <span>{t(CATEGORY_KEYS[cat])}</span>
              <span className="font-mono">{stats.pass}/{stats.total}</span>
            </button>
          ))}
        </div>
      </div>

      {attentionChecks.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t('tools.qualityNeedsAttention')}</h3>
            <Badge tone="warning" className="tabular-nums">{attentionChecks.length}</Badge>
          </div>
          <ul className="space-y-2">
            {attentionChecks.map((chk) => {
              const isFail = chk.status === 'fail';
              const isAutoFixable = AUTO_FIX_SET.has(chk.id);
              const isFixingThis = fixingTarget === chk.id;
              return (
                <li key={chk.id} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-start gap-2 text-[13px] font-semibold text-[var(--ink-primary)] min-w-0">
                      {isFail ? <XCircle className="h-4 w-4 shrink-0 text-[var(--semantic-danger)] mt-0.5" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" />}
                      <span>{chk.label}</span>
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isAutoFixable ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={Boolean(fixingTarget)}
                          loading={isFixingThis}
                          onClick={() => onFixCheck(chk.id)}
                          leftIcon={<WandSparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          {isFixingThis ? t('tools.qualityFixing') : t('tools.qualityFixThisBtn')}
                        </Button>
                      ) : (
                        <Badge tone={isFail ? 'danger' : 'warning'}>{isFail ? t('checker.statusFail') : t('checker.statusWarn')}</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-[12.5px] text-[var(--ink-secondary)] pl-6">{chk.detail}</p>
                  {chk.id === 'content-weak-verbs' && weakVerbFindings.length > 0 && (
                    <ul className="pl-6 space-y-0.5 text-[12px]">
                      {weakVerbFindings.slice(0, 3).map((w, idx) => (
                        <li key={idx} className="text-[var(--ink-secondary)]">
                          <span className="font-medium text-[var(--ink-primary)]">{w.location}:</span> &ldquo;{w.phrase}&rdquo; &rarr; <span className="text-[var(--accent-fg)]">{w.suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <QualityFixInlineCard
                    checkId={chk.id}
                    targetProfile={targetProfile}
                    missingKeywords={missingKeywords}
                    busy={Boolean(fixingTarget)}
                    onInlineFix={onInlineFix}
                  />
                  {chk.recommendation && <p className="text-[12px] text-[var(--accent-fg)] pl-6">{t('tools.qualitySuggestionPrefix')} {chk.recommendation}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {passedChecks.length > 0 && (
        <details className="group rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)]">
          <summary className="flex items-center justify-between gap-2 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-[13px] font-semibold text-[var(--ink-primary)] cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[var(--semantic-success)]" aria-hidden="true" />
              <span className="tabular-nums">{t('tools.qualityShowPassed', { count: passedChecks.length })}</span>
            </span>
            <ChevronDown className="h-4 w-4 text-[var(--ink-muted)] transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 border-t border-[var(--border-hairline)] p-2.5">
            {passedChecks.map((chk) => (
              <div key={chk.id} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2.5 py-2 text-[12px] space-y-0.5">
                <p className="font-medium text-[var(--ink-primary)] flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-success)]" aria-hidden="true" /><span className="truncate">{chk.label}</span></p>
                <p className="text-[var(--ink-secondary)] pl-5">{chk.detail}</p>
              </div>
            ))}
          </div>
        </details>
      )}

      {strengths.length > 0 && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-2 space-y-1">
          <p className="text-[12px] font-semibold text-[var(--ink-primary)]">{t('tools.qualityStrengthsHeading')}</p>
          <p className="text-[12px] text-[var(--ink-secondary)]">{strengths.join(' · ')}</p>
          {attentionChecks.length === 0 && recommendations.length > 0 && <p className="text-[12px] text-[var(--accent-fg)]">{recommendations[0]}</p>}
        </div>
      )}
    </Card>
  );
}
