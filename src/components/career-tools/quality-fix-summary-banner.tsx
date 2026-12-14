import { CheckCircle2, ChevronDown, RotateCcw } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { QualityFixChange } from './types';

export interface QualityFixSummaryBannerProps {
  beforeScore: number;
  afterScore: number;
  changes: QualityFixChange[];
  undoing: boolean;
  onUndo: () => void;
}

export function QualityFixSummaryBanner({
  beforeScore,
  afterScore,
  changes,
  undoing,
  onUndo,
}: QualityFixSummaryBannerProps) {
  const { t } = useI18n();
  const delta = afterScore - beforeScore;

  return (
    <Card surface="tile" padding="sm" className="border-[var(--semantic-success)]/40 bg-[var(--semantic-success-bg)]/45 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--semantic-success)]" aria-hidden="true" />
          <span className="text-[13px] font-semibold text-[var(--ink-primary)] tabular-nums">
            {t('tools.qualityScoreJump', { before: beforeScore, after: afterScore })}
          </span>
          {delta > 0 && (
            <Badge tone="success" className="font-mono tabular-nums">+{delta}</Badge>
          )}
          <span className="text-[12px] text-[var(--ink-secondary)]">
            · {t('tools.qualityChangesTitle', { count: changes.length })}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={undoing}
          onClick={onUndo}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('tools.qualityUndoFix')}
        </Button>
      </div>

      {changes.length > 0 && (
        <details className="group rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)]">
          <summary className="flex items-center justify-between gap-2 px-3 py-1.5 min-h-[36px] text-[12px] font-medium text-[var(--ink-secondary)] cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
            <span>{t('tools.qualityBeforeLabel')} / {t('tools.qualityAfterLabel')} ({changes.length})</span>
            <ChevronDown className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="border-t border-[var(--border-hairline)] px-3 py-2 space-y-1.5 text-[12px]">
            {changes.map((c, idx) => (
              <li key={`${c.checkId}-${idx}`} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-medium text-[var(--ink-primary)] shrink-0">{c.label}:</span>
                <span className="text-[var(--ink-muted)] truncate">{c.before}</span>
                <span className="text-[var(--ink-muted)] hidden sm:inline" aria-hidden="true">&rarr;</span>
                <span className="text-[var(--accent-fg)] truncate">{c.after}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}
