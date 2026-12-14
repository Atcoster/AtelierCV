import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent)] text-[var(--accent-ink)] border border-[var(--accent)] hover:bg-[var(--accent-hover)] active:translate-y-[0.5px]',
  secondary:
    'bg-[var(--bg-tray)] text-[var(--ink-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-canvas)] active:translate-y-[0.5px]',
  outline:
    'bg-[var(--bg-tile)] text-[var(--ink-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-tray)] hover:border-[var(--ink-muted)] active:translate-y-[0.5px]',
  ghost:
    'bg-transparent text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)] active:bg-[var(--bg-canvas)]',
  danger:
    'bg-[var(--semantic-danger-solid)] text-white border border-[var(--semantic-danger-solid)] hover:opacity-90 active:translate-y-[0.5px]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] sm:min-h-[32px] px-2.5 text-[12.5px] gap-1.5 rounded-lg',
  md: 'min-h-[44px] sm:min-h-[36px] px-3 text-[13px] gap-1.5 rounded-lg',
  lg: 'min-h-[48px] px-5 text-[15px] gap-2 rounded-xl',
  icon: 'min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] sm:h-8 sm:w-8 p-0 rounded-lg',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      type = 'button',
      children,
      ...props
    },
    ref,
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        data-touch-target={size === 'icon' ? 'icon' : undefined}
        className={cn(
          'inline-flex items-center justify-center font-medium select-none whitespace-nowrap',
          'transition-colors duration-150 ease-[var(--ease-atelier)]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
          'disabled:opacity-50 disabled:pointer-events-none',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
        )}
        {children}
        {!loading && rightIcon && (
          <span className="shrink-0 inline-flex">{rightIcon}</span>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
