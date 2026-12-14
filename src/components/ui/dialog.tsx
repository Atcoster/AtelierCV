import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Button } from './button';
import { isTopModalLayer, registerModalLayer, trapFocusOnTab } from './focus-trap';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  closeDisabled?: boolean;
}

const MAX_WIDTH_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeDisabled = false,
}: DialogProps) {
  const { t } = useI18n();
  const titleId = React.useId();
  const descId = React.useId();
  const panelRef = React.useRef<HTMLDivElement>(null);
  const onCloseRef = React.useRef(onClose);
  const closeDisabledRef = React.useRef(closeDisabled);

  React.useEffect(() => {
    onCloseRef.current = onClose;
    closeDisabledRef.current = closeDisabled;
  }, [onClose, closeDisabled]);

  React.useEffect(() => {
    if (!open) return;
    const layerId = Symbol('dialog');
    const unregisterLayer = registerModalLayer(layerId);
    const prevFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopModalLayer(layerId)) return;
      if (event.key === 'Escape' && !closeDisabledRef.current) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      trapFocusOnTab(panelRef.current, event);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unregisterLayer();
      window.removeEventListener('keydown', handleKeyDown);
      prevFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="presentation"
    >
      <div
        className="fixed inset-0 bg-[#181613]/45 backdrop-blur-sm"
        aria-hidden="true"
        onClick={() => {
          if (!closeDisabled) onClose();
        }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-10 w-full rounded-t-2xl sm:rounded-2xl border border-[var(--border-strong)]',
          'bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)]',
          'max-h-[90dvh] flex flex-col overflow-hidden focus:outline-none',
          MAX_WIDTH_MAP[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-4 sm:px-5 py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-display text-[20px] font-semibold tracking-tight text-[var(--ink-primary)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descId}
                className="mt-1 text-[13px] text-[var(--ink-secondary)]"
              >
                {description}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('common.close')}
            disabled={closeDisabled}
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className={cn('overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 text-[14px]', !footer && 'pb-[max(0.875rem,env(safe-area-inset-bottom))]')}>
          {children}
        </div>

        {footer && (
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end border-t border-[var(--border-hairline)] bg-[var(--bg-tray)] px-4 sm:px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = true,
  loading = false,
}: ConfirmDialogProps) {
  const { t } = useI18n();
  const resolvedConfirmLabel = confirmLabel ?? t('common.confirm');
  const resolvedCancelLabel = cancelLabel ?? t('common.cancel');

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      closeDisabled={loading}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {resolvedCancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {resolvedConfirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">
        {description}
      </p>
    </Dialog>
  );
}
