import * as React from 'react';
import { cn } from '@/lib/cn';

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
  side?: 'top' | 'bottom';
  align?: 'center' | 'left' | 'right';
  className?: string;
}

function canHover(): boolean {
  return typeof window.matchMedia !== 'function' || window.matchMedia('(hover: hover)').matches;
}

function isKeyboardFocus(target: EventTarget): boolean {
  if (typeof window.matchMedia !== 'function') return true;
  if (!(target instanceof Element)) return true;
  try {
    return target.matches(':focus-visible');
  } catch {
    return true;
  }
}

export function Tooltip({
  content,
  children,
  side = 'top',
  align = 'center',
  className,
}: TooltipProps) {
  const [open, setOpen] = React.useState(false);
  const tooltipId = React.useId();
  const alignClass =
    align === 'left' ? 'left-0' : align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2';

  return (
    <span
      className={cn('relative inline-flex items-center', className)}
      onMouseEnter={() => {
        if (canHover()) setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
      onFocusCapture={(event) => {
        if (isKeyboardFocus(event.target)) setOpen(true);
      }}
      onBlurCapture={() => setOpen(false)}
    >
      <span aria-describedby={open ? tooltipId : undefined}>{children}</span>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-50 whitespace-nowrap',
            alignClass,
            'rounded-md border border-[var(--border-strong)] bg-[var(--ink-primary)] px-2.5 py-1',
            'text-[12px] font-medium text-[var(--bg-tile)] shadow-sm',
            side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}
