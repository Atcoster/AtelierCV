import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastRecord extends ToastInput {
  id: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (toast: ToastInput) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const TONE_ICON_MAP: Record<ToastTone, React.ReactNode> = {
  success: <CheckCircle2 className="h-4 w-4 text-[var(--semantic-success)] shrink-0" aria-hidden="true" />,
  error: <AlertCircle className="h-4 w-4 text-[var(--semantic-danger)] shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="h-4 w-4 text-[var(--semantic-warning)] shrink-0" aria-hidden="true" />,
  info: <Info className="h-4 w-4 text-[var(--semantic-info)] shrink-0" aria-hidden="true" />,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [toasts, setToasts] = React.useState<ToastRecord[]>([]);

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = React.useCallback(
    (input: ToastInput) => {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const tone: ToastTone = input.tone ?? 'info';
      const duration = input.durationMs ?? 4500;

      setToasts((prev) => [...prev.slice(-3), { ...input, id, tone }]);

      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast],
  );

  const value = React.useMemo(
    () => ({ pushToast, dismissToast }),
    [pushToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="no-print pointer-events-none fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-4 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl border border-[var(--border-strong)]',
              'bg-[var(--bg-elevated)] p-3.5 text-[var(--ink-primary)] shadow-[var(--shadow-elevated)]',
            )}
          >
            <div className="mt-0.5">{TONE_ICON_MAP[toast.tone]}</div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[12px] leading-snug text-[var(--ink-secondary)]">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={t('common.close')}
              className="inline-flex h-11 w-11 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider.');
  }
  return ctx;
}
