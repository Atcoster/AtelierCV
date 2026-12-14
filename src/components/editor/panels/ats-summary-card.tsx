import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { ATSReport } from '@/types';

export interface ATSSummaryCardProps {
  report: ATSReport;
  passedCount: number;
  totalCount: number;
  partialKeywords: string[];
  strictMissingKeywords: string[];
}

/**
 * ATS score summary, check pass counts, and matched/partial/missing keyword badges.
 */
export function ATSSummaryCard({
  report,
  passedCount,
  totalCount,
  partialKeywords,
  strictMissingKeywords,
}: ATSSummaryCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="sm" className="space-y-2.5">
      <div className="grid grid-cols-3 gap-1.5 tabular-nums">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2">
          <span className="block truncate text-[11px] font-medium text-[var(--ink-muted)]">
            {t('checker.overallEstimate')}
          </span>
          <strong className="font-display text-[18px] text-[var(--ink-primary)]">
            {report.score}%
          </strong>
        </div>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2">
          <span className="block truncate text-[11px] font-medium text-[var(--ink-muted)]">
            {t('checker.keywordMatch')}
          </span>
          <strong className="font-display text-[18px] text-[var(--ink-primary)]">
            {Math.round(report.keywordCoveragePercent)}%
          </strong>
        </div>
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2">
          <span className="block truncate text-[11px] font-medium text-[var(--ink-muted)]">
            {t('checker.checksTitle')}
          </span>
          <strong className="font-display text-[18px] text-[var(--ink-primary)]">
            {passedCount}/{totalCount || 27}
          </strong>
        </div>
      </div>

      {report.summary && (
        <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
          {report.summary}
        </p>
      )}

      <details
        open={strictMissingKeywords.length > 0}
        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-2"
      >
        <summary className="cursor-pointer select-none text-[12px] font-medium text-[var(--ink-primary)]">
          {t('checker.keywordsSummary', {
            matched: report.matchedKeywords.length,
            missing: strictMissingKeywords.length,
          })}
        </summary>

        <div className="mt-2 space-y-2 pt-2 border-t border-[var(--border-hairline)]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--semantic-success)]">
              {t('checker.matchedKeywords')} ({report.matchedKeywords.length})
            </p>
            <div className="mt-1 flex flex-wrap gap-1">
              {report.matchedKeywords.length > 0 ? (
                report.matchedKeywords.map((kw) => (
                  <Badge key={kw} tone="success">
                    {kw}
                  </Badge>
                ))
              ) : (
                <span className="text-[12px] text-[var(--ink-muted)]">{t('common.none')}</span>
              )}
            </div>
          </div>

          {partialKeywords.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--semantic-warning)]">
                {t('checker.partialMatches')} ({partialKeywords.length})
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {partialKeywords.map((kw) => (
                  <Badge key={kw} tone="warning">
                    {kw}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
              {t('checker.missingKeywords')} ({strictMissingKeywords.length})
            </p>
            <div className="mt-1 flex flex-wrap gap-1">
              {strictMissingKeywords.length > 0 ? (
                strictMissingKeywords.map((kw) => (
                  <Badge key={kw} tone="neutral">
                    {kw}
                  </Badge>
                ))
              ) : (
                <span className="text-[12px] text-[var(--ink-muted)]">
                  {t('checker.noMissingKeywords')}
                </span>
              )}
            </div>
          </div>
        </div>
      </details>
    </Card>
  );
}
