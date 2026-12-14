import * as React from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  autoExpand?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, hint, error, id, rows = 4, autoExpand = true, onInput, ...props }, ref) => {
    const generatedId = React.useId();
    const textareaId = id ?? generatedId;
    const hintId = hint ? `${textareaId}-hint` : undefined;
    const errorId = error ? `${textareaId}-error` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
    const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

    const setRefs = React.useCallback(
      (node: HTMLTextAreaElement | null) => {
        textareaRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const resizeHeight = React.useCallback(() => {
      const el = textareaRef.current;
      if (!el) return;
      if (!autoExpand) {
        el.style.height = '';
        return;
      }
      el.style.height = 'auto';
      if (el.scrollHeight > 0) {
        el.style.height = `${el.scrollHeight}px`;
      }
    }, [autoExpand]);

    React.useLayoutEffect(() => {
      resizeHeight();
    }, [resizeHeight, props.value, props.defaultValue, rows]);

    const handleInput: React.InputEventHandler<HTMLTextAreaElement> = (e) => {
      resizeHeight();
      onInput?.(e);
    };

    return (
      <div className="w-full flex-1 flex flex-col gap-1.5 min-w-0">
        {label && (
          <label
            htmlFor={textareaId}
            className="text-[13px] font-medium text-[var(--ink-primary)]"
          >
            {label}
          </label>
        )}
        <textarea
          ref={setRefs}
          id={textareaId}
          rows={rows}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          onInput={handleInput}
          className={cn(
            'w-full min-w-0 rounded-lg border bg-[var(--bg-tile)] px-3 text-[16px] sm:text-[14px] leading-relaxed resize-y',
            rows === 1 ? 'py-2 min-h-[40px]' : 'py-2.5',
            autoExpand && 'overflow-y-hidden',
            'text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]',
            'transition-colors duration-150 focus:outline-none focus-visible:outline-none',
            error
              ? 'border-[var(--semantic-danger)] focus:border-[var(--semantic-danger)] focus:ring-[3px] focus:ring-[var(--semantic-danger)]/20'
              : 'border-[var(--border-strong)] hover:border-[var(--ink-muted)]/60 focus:border-[var(--accent)] focus:ring-[3px] focus:ring-[var(--accent)]/20',
            'disabled:opacity-60 disabled:bg-[var(--bg-tray)] disabled:cursor-not-allowed',
            className,
          )}
          {...props}
        />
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

Textarea.displayName = 'Textarea';
