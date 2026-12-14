import { useI18n } from '@/lib/i18n';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Full-viewport workspace skeleton displayed while routes or session state load.
 */
export function LoadingPage() {
  const { t } = useI18n();

  return (
    <div
      className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)] p-4 sm:p-6 lg:p-8"
      aria-busy="true"
      aria-label={t('common.loadingWorkspaceAria')}
    >
      <div className="w-full space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card surface="tile" padding="md" className="space-y-3">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-24 w-full" />
          </Card>
          <Card surface="tile" padding="md" className="space-y-3">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-24 w-full" />
          </Card>
          <Card surface="tile" padding="md" className="space-y-3 sm:col-span-2 lg:col-span-1">
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-24 w-full" />
          </Card>
        </div>
      </div>
    </div>
  );
}
