import { AlertCircle, RotateCw } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Button } from './button';

export interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorBanner({
  title,
  message,
  onRetry,
  retryLabel,
  className,
}: ErrorBannerProps) {
  const { t } = useI18n();
  const resolvedTitle = title ?? t('errors.generic');
  const resolvedRetryLabel = retryLabel ?? t('errors.tryAgain');

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--semantic-danger)]/35',
        'bg-[var(--semantic-danger-bg)] px-4 py-3.5 text-[var(--ink-primary)]',
        className,
      )}
    >
      <div className="flex items-start gap-3 min-w-0">
        <AlertCircle
          className="h-5 w-5 shrink-0 text-[var(--semantic-danger)] mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[var(--semantic-danger)]">
            {resolvedTitle}
          </p>
          <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)] break-words">
            {message}
          </p>
        </div>
      </div>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={<RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}
          className="shrink-0 self-start sm:self-center"
        >
          {resolvedRetryLabel}
        </Button>
      )}
    </div>
  );
}
