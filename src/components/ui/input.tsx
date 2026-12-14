import * as React from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, leftAddon, rightAddon, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

    return (
      <div className="flex flex-col gap-1 min-w-0">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[13px] font-medium text-[var(--ink-primary)]"
          >
            {label}
          </label>
        )}
        <div
          className={cn(
            'flex items-center rounded-lg border bg-[var(--bg-tile)] min-h-[44px] sm:min-h-[36px] px-2.5 gap-2',
            'transition-colors duration-150',
            error
              ? 'border-[var(--semantic-danger)] focus-within:border-[var(--semantic-danger)] focus-within:ring-[3px] focus-within:ring-[var(--semantic-danger)]/20'
              : 'border-[var(--border-strong)] hover:border-[var(--ink-muted)]/60 focus-within:border-[var(--accent)] focus-within:ring-[3px] focus-within:ring-[var(--accent)]/20',
            props.disabled && 'opacity-60 bg-[var(--bg-tray)] hover:border-[var(--border-strong)]',
          )}
        >
          {leftAddon && (
            <span className="text-[var(--ink-muted)] shrink-0 inline-flex">
              {leftAddon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={cn(
              'w-full min-w-0 min-h-[42px] sm:min-h-[34px] bg-transparent text-[16px] sm:text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]',
              'focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed',
              className,
            )}
            {...props}
          />
          {rightAddon && (
            <span className="text-[var(--ink-muted)] shrink-0 inline-flex">
              {rightAddon}
            </span>
          )}
        </div>
        {error && (
          <p id={errorId} className="text-[12px] font-medium text-[var(--semantic-danger)]">
            {error}
          </p>
        )}
        {!error && hint && (
          <p id={hintId} className="text-[12px] text-[var(--ink-muted)]">
            {hint}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
