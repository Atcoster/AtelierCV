import * as React from 'react';
import { AlertTriangle, Globe } from 'lucide-react';
import { Button, ErrorBanner, Input, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { JobAnalysis } from '@/types';
import { importJobFromUrlRequest } from './tools-mutations';
import type { ToolsStudioContext } from './types';

export function isStandaloneHttpUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value.trim());
}

export function consumePastedHttpUrl(e: React.ClipboardEvent): string | null {
  const pasted = e.clipboardData.getData('text').trim();
  if (!isStandaloneHttpUrl(pasted)) return null;
  e.preventDefault();
  return pasted;
}

export interface JobUrlImportBarProps {
  context: ToolsStudioContext;
  pendingUrl?: string | null;
  onPendingUrlHandled?: () => void;
  onImported: (payload: { analysis: JobAnalysis; blocked: boolean }) => void;
}

export function JobUrlImportBar({
  context,
  pendingUrl,
  onPendingUrlHandled,
  onImported,
}: JobUrlImportBarProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [url, setUrl] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const [blockedNotice, setBlockedNotice] = React.useState(false);

  const requestSeqRef = React.useRef(0);
  const lastAttemptRef = React.useRef('');
  const onImportedRef = React.useRef(onImported);
  onImportedRef.current = onImported;

  React.useEffect(() => () => { requestSeqRef.current += 1; }, []);

  const runImport = React.useCallback(
    async (rawUrl: string) => {
      const target = rawUrl.trim();
      if (!isStandaloneHttpUrl(target)) {
        setValidationError(t('tools.jobUrlInvalidError'));
        setFetchError(null);
        setBlockedNotice(false);
        return;
      }
      const seq = ++requestSeqRef.current;
      lastAttemptRef.current = target;
      setValidationError(null);
      setFetchError(null);
      setBlockedNotice(false);
      setLoading(true);
      try {
        const { jobAnalysis, fetchWarning } = await importJobFromUrlRequest(
          target,
          t('applications.extractFailedFallback'),
        );
        if (seq !== requestSeqRef.current) return;
        context.registerJobAnalysis(jobAnalysis);
        const blocked = Boolean(fetchWarning) || jobAnalysis.rawDescription.trim().length < 60;
        setBlockedNotice(blocked);
        if (!blocked) pushToast({ title: t('tools.jobUrlImportedToast'), tone: 'success' });
        onImportedRef.current({ analysis: jobAnalysis, blocked });
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setFetchError(err instanceof Error ? err.message : t('applications.extractFailedFallback'));
      } finally {
        if (seq === requestSeqRef.current) setLoading(false);
      }
    },
    [context, pushToast, t],
  );

  React.useEffect(() => {
    const next = pendingUrl?.trim();
    if (!next) return;
    setUrl(next);
    onPendingUrlHandled?.();
    void runImport(next);
  }, [pendingUrl, onPendingUrlHandled, runImport]);

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-2 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-2 items-end min-w-0">
        <Input
          label={t('tools.jobUrlLabel')}
          type="url"
          placeholder={t('tools.jobUrlPlaceholder')}
          value={url}
          disabled={loading}
          aria-invalid={Boolean(validationError) || undefined}
          leftAddon={<Globe className="h-3.5 w-3.5" aria-hidden="true" />}
          onChange={(e) => {
            setUrl(e.target.value);
            if (validationError) setValidationError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void runImport(url);
            }
          }}
        />
        <Button
          type="button"
          variant="secondary"
          size="md"
          loading={loading}
          disabled={loading}
          onClick={() => void runImport(url)}
          className="w-full sm:w-auto shrink-0"
        >
          {loading ? t('tools.jobUrlFetching') : t('tools.jobUrlFetchBtn')}
        </Button>
      </div>
      {validationError && (
        <p role="alert" className="text-[12px] font-medium text-[var(--semantic-danger)]">{validationError}</p>
      )}
      {blockedNotice && (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] px-2.5 py-2 text-[12px] text-[var(--ink-primary)] min-w-0">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" />
          <span className="min-w-0">{t('tools.jobUrlBlockedWarning')}</span>
        </div>
      )}
      {fetchError && (
        <ErrorBanner message={fetchError} onRetry={() => void runImport(lastAttemptRef.current || url)} />
      )}
    </div>
  );
}
