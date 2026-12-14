import * as React from 'react';
import { Link } from 'react-router';
import { AlertTriangle, ArrowLeft, RotateCcw } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export interface ErrorFallbackProps {
  error?: Error | null;
  onReset: () => void;
}

/**
 * Editorial error recovery card shown when a route boundary catches a runtime failure.
 */
export function ErrorFallback({ error, onReset }: ErrorFallbackProps) {
  const { t } = useI18n();

  React.useEffect(() => {
    if (error) {
      console.error('[AtelierCV boundary error]', error.message || 'Unknown error');
    }
  }, [error]);

  return (
    <main
      id="atelier-main"
      className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-primary)] p-4 sm:p-6"
    >
      <Card
        surface="elevated"
        padding="lg"
        className="w-full max-w-md space-y-5 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--semantic-danger)]/30 bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger)]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-[24px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {t('errors.boundaryTitle')}
          </h1>
          <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">
            {t('errors.boundaryBody')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
          <Button
            variant="primary"
            onClick={onReset}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          >
            {t('errors.tryAgain')}
          </Button>
          <Link
            to="/dashboard"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tile)] px-4 min-h-[44px] sm:min-h-[36px] text-[14px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-tray)] transition-colors duration-150"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('errors.backToDashboard')}</span>
          </Link>
        </div>
      </Card>
    </main>
  );
}

export interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * React class error boundary catching unexpected client rendering errors in routes.
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  reset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return <ErrorFallback error={this.state.error} onReset={this.reset} />;
    }
    return this.props.children;
  }
}
