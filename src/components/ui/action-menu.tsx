import * as React from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';

export interface ActionMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  destructive?: boolean;
  dividerBefore?: boolean;
}

export interface ActionMenuProps {
  items: ActionMenuItem[];
  label?: string;
  align?: 'left' | 'right';
  disabled?: boolean;
  size?: 'sm' | 'md';
  triggerVariant?: 'outline' | 'ghost';
  className?: string;
  trigger?: React.ReactNode;
}

type TriggerCloneProps = {
  onClick?: React.MouseEventHandler; onKeyDown?: React.KeyboardEventHandler;
  'aria-haspopup'?: 'menu'; 'aria-expanded'?: boolean; 'aria-controls'?: string;
};

function computeMenuPos(triggerEl: HTMLElement, menuEl: HTMLElement, align: 'left' | 'right') {
  const tr = triggerEl.getBoundingClientRect();
  const mr = menuEl.getBoundingClientRect();
  const [vh, vw] = [window.innerHeight, window.innerWidth];
  const maxHeight = vh - 16;
  const mh = Math.min(mr.height, Math.max(80, maxHeight));
  const rawTop = tr.bottom + 6 + mh > vh - 8 && tr.top - 6 - mh >= 8 ? tr.top - 6 - mh : tr.bottom + 6;
  const top = Math.min(Math.max(8, rawTop), Math.max(8, vh - mh - 8));
  const rawLeft = align === 'left' ? tr.left : tr.right - mr.width;
  return { top, left: Math.min(Math.max(8, rawLeft), Math.max(8, vw - mr.width - 8)), maxHeight };
}

/** Portal-rendered overflow menu with two-pass viewport clamping and keyboard navigation. */
export function ActionMenu({
  items, label, align = 'right', disabled = false, size = 'sm',
  triggerVariant = 'outline', className, trigger,
}: ActionMenuProps) {
  const { t } = useI18n();
  const menuId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState({ top: 0, left: 0, maxHeight: 320 });
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const triggerWrapRef = React.useRef<HTMLSpanElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const pendingFocusRef = React.useRef<'first' | 'last' | null>(null);
  const getTriggerEl = () => triggerRef.current ?? triggerWrapRef.current;
  const getMenuItems = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []);
  const focusTrigger = React.useCallback(() => {
    if (triggerRef.current) { triggerRef.current.focus(); return; }
    triggerWrapRef.current?.querySelector<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])')?.focus();
  }, []);
  const updatePosition = React.useCallback(() => {
    const triggerEl = getTriggerEl();
    if (triggerEl && menuRef.current) setPos(computeMenuPos(triggerEl, menuRef.current, align));
  }, [align]);

  React.useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  React.useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const pending = pendingFocusRef.current;
    if (pending) {
      pendingFocusRef.current = null;
      const enabled = getMenuItems();
      (pending === 'first' ? enabled[0] : enabled[enabled.length - 1])?.focus();
    }
  }, [open, items.length, updatePosition]);

  React.useEffect(() => {
    if (!open) return;
    const onScroll = (e: Event) => {
      if (!(e.target instanceof Node && menuRef.current?.contains(e.target))) setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !getTriggerEl()?.contains(e.target) && !menuRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); focusTrigger(); return; }
      if (e.key === 'Tab') { setOpen(false); return; }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        const enabled = getMenuItems();
        if (enabled.length === 0) return;
        e.preventDefault();
        const idx = enabled.findIndex((el) => el === document.activeElement);
        const next = e.key === 'ArrowDown' ? (idx < 0 ? 0 : (idx + 1) % enabled.length)
          : e.key === 'ArrowUp' ? (idx < 0 ? enabled.length - 1 : (idx - 1 + enabled.length) % enabled.length)
          : e.key === 'End' ? enabled.length - 1 : 0;
        enabled[next]?.focus();
      }
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('resize', updatePosition);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', updatePosition);
      window.visualViewport?.removeEventListener('resize', updatePosition);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, updatePosition, focusTrigger]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled || open || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    pendingFocusRef.current = e.key === 'ArrowDown' ? 'first' : 'last';
    setOpen(true);
  };

  const resolvedLabel = label ?? t('common.moreActions');
  const customElement = trigger && React.isValidElement<TriggerCloneProps>(trigger) ? trigger : null;
  return (
    <>
      {customElement ? (
        <span ref={triggerWrapRef} className={cn('inline-flex', className)}>
          {React.cloneElement(customElement, {
            'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': open ? menuId : undefined,
            onClick: (e) => { customElement.props.onClick?.(e); if (!disabled) setOpen((p) => !p); },
            onKeyDown: (e) => { customElement.props.onKeyDown?.(e); handleTriggerKeyDown(e); },
          })}
        </span>
      ) : (
        <button
          ref={triggerRef} type="button" disabled={disabled} aria-haspopup="menu" aria-expanded={open}
          data-touch-target="icon"
          aria-controls={open ? menuId : undefined} aria-label={resolvedLabel}
          onClick={() => setOpen((prev) => !prev)} onKeyDown={handleTriggerKeyDown}
          className={cn(
            'inline-flex items-center justify-center rounded-lg border transition-colors duration-150',
            'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-50 disabled:pointer-events-none',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] min-h-[44px] min-w-[44px]',
            !trigger && (size === 'sm' ? 'sm:min-h-[32px] sm:min-w-[32px] sm:h-8 sm:w-8' : 'sm:min-h-[36px] sm:min-w-[36px] sm:h-9 sm:w-9'),
            triggerVariant === 'ghost' ? 'border-transparent bg-transparent hover:bg-[var(--bg-tray)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-tray)]',
            className,
          )}
        >
          {trigger ?? <MoreHorizontal className="h-4 w-4" aria-hidden="true" />}
        </button>
      )}
      {open && typeof document !== 'undefined' && createPortal(
        <div ref={menuRef} id={menuId} role="menu" aria-label={resolvedLabel} style={{ top: pos.top, left: pos.left, maxHeight: pos.maxHeight }}
          className="no-print fixed z-[55] min-w-[184px] max-w-[260px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1 shadow-[var(--shadow-elevated)] overflow-y-auto">
          {items.map((item) => (
            <React.Fragment key={item.id}>
              {item.dividerBefore && <div role="separator" className="my-1 border-t border-[var(--border-hairline)]" />}
              <button type="button" role="menuitem" tabIndex={-1} disabled={item.disabled}
                onClick={() => { if (item.disabled) return; setOpen(false); focusTrigger(); item.onSelect(); }}
                className={cn(
                  'w-full flex items-center gap-2 rounded-lg px-2.5 min-h-[44px] sm:min-h-[32px] text-left text-[13px] font-medium transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:opacity-45 disabled:pointer-events-none',
                  item.destructive ? 'text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] focus-visible:bg-[var(--semantic-danger-bg)]'
                    : 'text-[var(--ink-primary)] hover:bg-[var(--bg-tray)] focus-visible:bg-[var(--bg-tray)]',
                )}>
                {item.icon && <span className="shrink-0 inline-flex" aria-hidden="true">{item.icon}</span>}
                <span className="truncate">{item.label}</span>
              </button>
            </React.Fragment>
          ))}
        </div>, document.body)}
    </>
  );
}
