import * as React from 'react';
import { cn } from '@/lib/cn';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  idPrefix?: string;
  className?: string;
  scrollable?: boolean;
}

export function Tabs({
  items,
  value,
  onChange,
  ariaLabel = 'Sections',
  idPrefix,
  className,
  scrollable = false,
}: TabsProps) {
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    const enabledIndices = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx >= 0);
    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(index);
    let targetIdx: number | undefined;

    if (event.key === 'ArrowRight') {
      targetIdx = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (event.key === 'ArrowLeft') {
      targetIdx =
        enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === 'Home') {
      targetIdx = enabledIndices[0];
    } else if (event.key === 'End') {
      targetIdx = enabledIndices[enabledIndices.length - 1];
    }

    if (targetIdx !== undefined) {
      event.preventDefault();
      const targetItem = items[targetIdx];
      if (targetItem) {
        onChange(targetItem.id);
        const nextTab = tabRefs.current[targetIdx];
        nextTab?.focus();
        nextTab?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-0.5',
        scrollable ? 'flex-nowrap overflow-x-auto max-w-full' : 'flex-wrap',
        className,
      )}
    >
      {items.map((item, idx) => {
        const isActive = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={idPrefix ? `${idPrefix}-tab-${item.id}` : undefined}
            role="tab"
            type="button"
            aria-selected={isActive}
            aria-controls={idPrefix ? `${idPrefix}-panel-${item.id}` : undefined}
            tabIndex={isActive ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-lg px-2.5 min-h-[44px] sm:min-h-[32px]',
              'text-[12.5px] font-medium whitespace-nowrap select-none',
              'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
              'disabled:opacity-45 disabled:pointer-events-none',
              isActive
                ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)] shadow-[var(--shadow-tile)] border border-[var(--border-hairline)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-tile)]/60 border border-transparent',
            )}
          >
            {item.icon && <span className="shrink-0 inline-flex">{item.icon}</span>}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={cn(
                  'tabular-nums rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none',
                  isActive
                    ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--ink-muted)]',
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
