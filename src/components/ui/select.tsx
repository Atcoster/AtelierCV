import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, hint, error, options, children, id, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;
    const hintId = hint ? `${selectId}-hint` : undefined;
    const errorId = error ? `${selectId}-error` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

    return (
      <div className="flex flex-col gap-1 min-w-0">
        {label && (
          <label
            htmlFor={selectId}
            className="text-[13px] font-medium text-[var(--ink-primary)]"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={cn(
              'w-full appearance-none rounded-lg border bg-[var(--bg-tile)] min-h-[44px] sm:min-h-[36px] pl-2.5 pr-8 text-[16px] sm:text-[14px]',
              'text-[var(--ink-primary)] transition-colors duration-150 focus:outline-none focus-visible:outline-none',
              error
                ? 'border-[var(--semantic-danger)] focus:border-[var(--semantic-danger)] focus:ring-[3px] focus:ring-[var(--semantic-danger)]/20'
                : 'border-[var(--border-strong)] hover:border-[var(--ink-muted)]/60 focus:border-[var(--accent)] focus:ring-[3px] focus:ring-[var(--accent)]/20',
              'disabled:opacity-60 disabled:bg-[var(--bg-tray)] disabled:cursor-not-allowed',
              className,
            )}
            {...props}
          >
            {options
              ? options.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    className="bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
                  >
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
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

Select.displayName = 'Select';
