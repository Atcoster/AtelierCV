import { useNavigate } from 'react-router';
import { FileText } from 'lucide-react';
import { EmptyState, ErrorBanner, Skeleton } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export function EditorStudioLoadingSkeleton() {
  return (
    <div className="h-full flex-1 min-h-0 flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <div className="shrink-0 border-b border-[var(--border-hairline)] bg-[var(--bg-tray)] px-4 py-3 flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-64" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)_320px] xl:grid-cols-[380px_minmax(0,1fr)_340px] min-h-0 overflow-hidden">
        <div className="hidden lg:block border-r border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-tray)]">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
        <div className="bg-[#EAE6DF] [[data-theme=dark]_&]:bg-[#141619] p-4 sm:p-8 flex justify-center">
          <Skeleton className="h-[580px] w-full max-w-[420px] rounded-lg" />
        </div>
        <div className="hidden lg:block border-l border-[var(--border-hairline)] p-4 space-y-3 bg-[var(--bg-tray)]">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      </div>
    </div>
  );
}

export function EditorStudioErrorState({
  loadError,
  onRetry,
}: {
  loadError: string | null;
  onRetry: () => void;
}) {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6 py-10 space-y-4">
      {loadError && (
        <ErrorBanner
          title={t('editor.openErrorTitle')}
          message={loadError}
          onRetry={onRetry}
        />
      )}
      <EmptyState
        icon={<FileText className="h-5 w-5" aria-hidden="true" />}
        title={t('editor.unavailableTitle')}
        description={t('editor.unavailableDesc')}
        action={
          <button
            type="button"
            onClick={() => navigate('/cvs')}
            className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-[14px] font-medium text-white"
          >
            {t('editor.goToCvLibrary')}
          </button>
        }
      />
    </div>
  );
}
