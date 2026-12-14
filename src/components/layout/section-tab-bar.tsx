import { Link } from 'react-router';
import { cn } from '@/lib/cn';

export interface SectionTabItem {
  id: string;
  label: string;
  to: string;
  active: boolean;
  count?: number;
}

export interface SectionTabBarProps {
  items: SectionTabItem[];
  ariaLabel: string;
  className?: string;
}

/** Route-linked horizontal sub-tabs that keep sibling studio views unified without duplicating URL state. */
export function SectionTabBar({ items, ariaLabel, className }: SectionTabBarProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        'no-print flex flex-wrap items-center gap-1.5 border-b border-[var(--border-hairline)] pb-2.5',
        className,
      )}
    >
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.to}
          aria-current={item.active ? 'page' : undefined}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg border px-3 min-h-[40px] sm:min-h-[34px] text-[13px] font-medium',
            'transition-colors duration-150 ease-[var(--ease-atelier)]',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
            item.active
              ? 'border-[var(--accent)]/35 bg-[var(--accent-tint)] text-[var(--accent-fg)] font-semibold'
              : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] text-[var(--ink-secondary)] hover:bg-[var(--bg-tile)] hover:text-[var(--ink-primary)]',
          )}
        >
          <span>{item.label}</span>
          {typeof item.count === 'number' && (
            <span
              className={cn(
                'inline-flex items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums',
                item.active
                  ? 'bg-[var(--accent)]/15 text-[var(--accent-fg)]'
                  : 'bg-[var(--bg-tile)] text-[var(--ink-muted)]',
              )}
            >
              {item.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
