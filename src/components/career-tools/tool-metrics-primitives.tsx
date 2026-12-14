import * as React from 'react';
import { Copy, Download } from 'lucide-react';
import { Badge, Button, type BadgeTone } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';

const BAR_TONE = {
  accent: 'bg-[var(--accent)]',
  success: 'bg-[var(--semantic-success)]',
  warning: 'bg-[var(--semantic-warning)]',
  danger: 'bg-[var(--semantic-danger)]',
} as const;

const PILL_TONE = {
  neutral: 'bg-[var(--bg-tray)] border-[var(--border-hairline)] text-[var(--ink-primary)]',
  accent: 'bg-[var(--accent-tint)] border-[var(--accent)]/25 text-[var(--accent-fg)]',
  success: 'bg-[var(--semantic-success-bg)] border-[var(--semantic-success)]/25 text-[var(--semantic-success)]',
  warning: 'bg-[var(--semantic-warning-bg)] border-[var(--semantic-warning)]/25 text-[var(--semantic-warning)]',
  danger: 'bg-[var(--semantic-danger-bg)] border-[var(--semantic-danger)]/25 text-[var(--semantic-danger)]',
} as const;

/** Compact horizontal progress indicator using compositor-only scaleX transform. */
export function ScoreBar({
  label,
  score,
  tone = 'accent',
  className,
}: { label: string; score: number; tone?: keyof typeof BAR_TONE; className?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--ink-secondary)] truncate">{label}</span>
        <span className="font-mono tabular-nums font-semibold text-[var(--ink-primary)] shrink-0">{clamped}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[var(--bg-canvas)] border border-[var(--border-hairline)] overflow-hidden">
        <div
          className={cn('h-full w-full origin-left transition-transform duration-200 ease-[var(--ease-atelier)]', BAR_TONE[tone])}
          style={{ transform: `scaleX(${clamped / 100})` }}
        />
      </div>
    </div>
  );
}

/** Compact studio metric pill with tabular numerics. */
export function StatPill({
  label,
  value,
  tone = 'neutral',
  className,
}: { label: string; value: React.ReactNode; tone?: keyof typeof PILL_TONE; className?: string }) {
  return (
    <div className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs', PILL_TONE[tone], className)}>
      <span className="text-[var(--ink-muted)] font-medium">{label}</span>
      <span className="font-mono tabular-nums font-semibold">{value}</span>
    </div>
  );
}

/** Displays character count against platform limits with warning/danger threshold states. */
export function CharLimitBar({
  count,
  maxChars,
  seeMoreAt,
  label,
  className,
}: { count: number; maxChars: number; seeMoreAt?: number; label?: string; className?: string }) {
  const { t } = useI18n();
  const isOver = count > maxChars;
  const isNear = !isOver && (count >= maxChars * 0.9 || (seeMoreAt !== undefined && count > seeMoreAt));
  const toneClass = isOver ? 'text-[var(--semantic-danger)]' : isNear ? 'text-[var(--semantic-warning)]' : 'text-[var(--ink-muted)]';

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-2 text-[11.5px]', className)}>
      <div className="flex items-center gap-2 min-w-0">
        {label && <span className="text-[var(--ink-secondary)] font-medium truncate">{label}</span>}
        {seeMoreAt !== undefined && <span className="text-[var(--ink-muted)]">{t('tools.seeMoreCut', { limit: seeMoreAt })}</span>}
      </div>
      <span className={cn('font-mono tabular-nums font-medium shrink-0', toneClass)}>{t('tools.charsLimit', { count, max: maxChars })}</span>
    </div>
  );
}

export interface ResultHeaderBarProps {
  modeLabel: string;
  modeTone?: BadgeTone;
  onCopy?: () => void;
  onExportMarkdown?: () => void;
  copyLabel?: string;
  exportLabel?: string;
  extraActions?: React.ReactNode;
  className?: string;
}

/** Standard grounded-mode badge + Copy / Export .md action bar for tool results. */
export function ResultHeaderBar({
  modeLabel, modeTone = 'accent', onCopy, onExportMarkdown, copyLabel, exportLabel, extraActions, className,
}: ResultHeaderBarProps) {
  const { t } = useI18n();
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-2', className)}>
      <Badge tone={modeTone}>{modeLabel}</Badge>
      <div className="flex flex-wrap items-center gap-1.5">
        {extraActions}
        {onCopy && (
          <Button variant="outline" size="sm" onClick={onCopy} leftIcon={<Copy className="h-3.5 w-3.5" aria-hidden="true" />}>
            {copyLabel ?? t('tools.copyButton')}
          </Button>
        )}
        {onExportMarkdown && (
          <Button variant="outline" size="sm" onClick={onExportMarkdown} leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}>
            {exportLabel ?? t('tools.exportMarkdown')}
          </Button>
        )}
      </div>
    </div>
  );
}
