import * as React from 'react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)]',
        'bg-[var(--bg-tray)] px-6 py-10 text-center',
        className,
      )}
    >
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--accent-fg)]">
          {icon}
        </div>
      )}
      <h3 className="font-display text-[19px] font-semibold text-[var(--ink-primary)]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-[14px] leading-relaxed text-[var(--ink-secondary)]">
        {description}
      </p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2.5">{action}</div>}
    </div>
  );
}
