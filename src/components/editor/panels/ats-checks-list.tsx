import { AlertCircle, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { AUTO_FIXABLE_CHECK_IDS } from '@/lib/ai/career-tools/quality-fixer/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { ATSCheckItem } from '@/types';
import type { CheckFilter } from './ats-helpers';

const AUTO_FIX_SET = new Set<string>(AUTO_FIXABLE_CHECK_IDS);

export interface ATSChecksListProps {
  totalChecksCount: number;
  tier1Count: number;
  tier2Count: number;
  filteredChecks: ATSCheckItem[];
  tierFilter: CheckFilter;
  fixingId?: string | null;
  onTierFilterChange: (next: CheckFilter) => void;
  onAutoFixCheck?: (checkId: string) => void;
  onOpenAssistantTab?: () => void;
}

/**
 * Filterable Tier 1 (ATS) and Tier 2 (Content) audit checklist card.
 */
export function ATSChecksList({
  totalChecksCount,
  tier1Count,
  tier2Count,
  filteredChecks,
  tierFilter,
  fixingId = null,
  onTierFilterChange,
  onAutoFixCheck,
  onOpenAssistantTab,
}: ATSChecksListProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="sm" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[13px] font-semibold text-[var(--ink-primary)]">
          {t('checker.checksTitle')}
        </h4>
        {onOpenAssistantTab && (
          <button
            type="button"
            onClick={onOpenAssistantTab}
            className="text-[12px] font-semibold text-[var(--accent-fg)] hover:underline"
          >
            {t('checker.fixInAssistant')}
          </button>
        )}
      </div>

      <div
        role="tablist"
        aria-label={t('checker.checksTitle')}
        className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-1"
      >
        {(
          [
            { id: 'all', label: t('checker.filterAll', { count: totalChecksCount }) },
            { id: 'ats', label: t('checker.filterTier1', { count: tier1Count }) },
            { id: 'content', label: t('checker.filterTier2', { count: tier2Count }) },
          ] as const
        ).map((tab) => {
          const active = tierFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTierFilterChange(tab.id)}
              className={cn(
                'rounded-md px-2 min-h-[44px] sm:min-h-[30px] text-[11px] font-semibold tabular-nums transition-colors duration-150 truncate',
                active
                  ? 'bg-[var(--bg-tile)] text-[var(--accent-fg)] shadow-[var(--shadow-tile)] border border-[var(--border-hairline)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <ul className="space-y-2">
        {filteredChecks.map((chk) => (
          <li
            key={chk.id}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-1.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                {chk.status === 'pass' && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--semantic-success)] mt-0.5" aria-hidden="true" />
                )}
                {chk.status === 'warn' && (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" />
                )}
                {chk.status === 'fail' && (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[var(--semantic-danger)] mt-0.5" aria-hidden="true" />
                )}
                <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                  {chk.label}
                </span>
              </div>
              <Badge
                tone={
                  chk.status === 'pass'
                    ? 'success'
                    : chk.status === 'warn'
                      ? 'warning'
                      : 'danger'
                }
                className="shrink-0"
              >
                {chk.status === 'pass'
                  ? t('checker.statusPass')
                  : chk.status === 'warn'
                    ? t('checker.statusWarn')
                    : t('checker.statusFail')}
              </Badge>
            </div>
            <p className="text-[12px] text-[var(--ink-secondary)]">{chk.detail}</p>
            {chk.issueSamples && chk.issueSamples.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {chk.issueSamples.slice(0, 5).map((sample, idx) => (
                  <span
                    key={`${sample}-${idx}`}
                    className="rounded border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-1.5 py-0.5 text-[11px] text-[var(--ink-secondary)]"
                  >
                    {sample}
                  </span>
                ))}
              </div>
            )}
            {chk.recommendation && (
              <p className="text-[12px] text-[var(--accent-fg)]">{chk.recommendation}</p>
            )}
            {chk.status !== 'pass' && onAutoFixCheck && AUTO_FIX_SET.has(chk.id) && (
              <div className="pt-0.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={fixingId === chk.id}
                  disabled={fixingId !== null}
                  onClick={() => onAutoFixCheck(chk.id)}
                  leftIcon={<Sparkles className="h-3 w-3 text-[var(--accent-fg)]" aria-hidden="true" />}
                >
                  {t('checker.fixCheckAiBtn')}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
