import * as React from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: 'tile' | 'tray' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const SURFACE_MAP = {
  tile: 'bg-[var(--bg-tile)] border-[var(--border-hairline)]',
  tray: 'bg-[var(--bg-tray)] border-[var(--border-hairline)]',
  elevated: 'bg-[var(--bg-elevated)] border-[var(--border-strong)] shadow-[var(--shadow-elevated)]',
};

const PADDING_MAP = {
  none: '',
  sm: 'p-3',
  md: 'p-3.5',
  lg: 'p-4',
};

export function Card({
  className,
  surface = 'tile',
  padding = 'md',
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border',
        SURFACE_MAP[surface],
        PADDING_MAP[padding],
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-start justify-between gap-3 mb-2.5', className)}
      {...props}
    />
  );
}

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: 'h2' | 'h3' | 'h4';
}

export function CardTitle({
  as: HeadingTag = 'h3',
  className,
  ...props
}: CardTitleProps) {
  return (
    <HeadingTag
      className={cn(
        'text-[16px] font-semibold tracking-tight text-[var(--ink-primary)]',
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-[13px] text-[var(--ink-secondary)] mt-0.5', className)}
      {...props}
    />
  );
}
