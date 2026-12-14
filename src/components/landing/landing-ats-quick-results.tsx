import { CheckCircle2, TriangleAlert } from 'lucide-react';
import type { ATSCheckItem } from '@/types';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui';

export interface QuickCheckAuditSummary {
  score: number;
  totalBullets: number;
  strongBullets: number;
  topIssues: ATSCheckItem[];
}

/**
 * Right-hand live ATS score, bullet quality counter, and top 3 fix recommendations.
 */
export function LandingAtsQuickResults({
  audit,
}: {
  audit: QuickCheckAuditSummary | null;
}) {
  const { t } = useI18n();

  if (!audit) {
    return (
      <div className="lg:col-span-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-4">
        <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)] py-6 text-center">
          {t('landing.quickCheckEmptyHint')}
        </p>
      </div>
    );
  }

  return (
    <div className="lg:col-span-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <p className="text-[11.5px] uppercase tracking-[0.06em] font-semibold text-[var(--ink-muted)]">
            {t('landing.quickCheckScoreLabel')}
          </p>
          <p className="font-display text-[32px] font-semibold tabular-nums text-[var(--ink-primary)] leading-tight">
            {audit.score}%
          </p>
        </div>
        <Badge
          tone={audit.score >= 80 ? 'success' : audit.score >= 60 ? 'warning' : 'danger'}
        >
          {t('landing.quickCheckBulletsLabel', {
            strong: audit.strongBullets,
            total: audit.totalBullets,
          })}
        </Badge>
      </div>

      {audit.topIssues.length === 0 ? (
        <div className="flex items-center gap-2 text-[13px] text-[var(--semantic-success)] font-medium">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('landing.quickCheckAllClear')}</span>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[12px] font-semibold text-[var(--ink-primary)]">
            {t('landing.quickCheckTopFixes')}
          </p>
          {audit.topIssues.map((issue) => (
            <div
              key={issue.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 text-[12px] space-y-0.5"
            >
              <div className="flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                <TriangleAlert
                  className="h-3.5 w-3.5 text-[var(--semantic-warning)] shrink-0"
                  aria-hidden="true"
                />
                <span>{issue.label}</span>
              </div>
              {issue.recommendation && (
                <p className="text-[11.5px] text-[var(--ink-secondary)] leading-snug pl-5">
                  {issue.recommendation}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="text-[11px] text-[var(--ink-muted)]">{t('checker.disclaimer')}</p>
    </div>
  );
}
