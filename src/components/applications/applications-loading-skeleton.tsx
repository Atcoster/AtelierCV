import { Skeleton } from '@/components/ui';

export function ApplicationsLoadingSkeleton() {
  return (
    <div className="w-full space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] pb-3">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-36" />
        </div>
      </div>
      <Skeleton className="h-9 w-full" rounded="lg" />
      <Skeleton className="h-12 w-full" rounded="lg" />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-80 w-[min(310px,calc(100vw-2.5rem))] shrink-0" rounded="lg" />
        ))}
      </div>
    </div>
  );
}
