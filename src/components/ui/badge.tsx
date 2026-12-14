import * as React from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-[var(--bg-tray)] text-[var(--ink-secondary)] border-[var(--border-hairline)]',
  accent:
    'bg-[var(--accent-tint)] text-[var(--accent-fg)] border-[var(--accent)]/25',
  success:
    'bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] border-[var(--semantic-success)]/25',
  warning:
    'bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning)] border-[var(--semantic-warning)]/25',
  danger:
    'bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger)] border-[var(--semantic-danger)]/25',
  info:
    'bg-[var(--semantic-info-bg)] text-[var(--semantic-info)] border-[var(--semantic-info)]/25',
};

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[12px] font-medium leading-4 whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    />
  );
}
