import { ConfirmDialog, Skeleton } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVDocument } from '@/types';
import { CompareCVsModal } from './compare-cvs-modal';

export function CvsLoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-3">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="h-12 w-full" rounded="lg" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-[340px] w-full" rounded="lg" />
        ))}
      </div>
    </div>
  );
}

interface CvsOverlaysProps {
  compareOpen: boolean;
  onCloseCompare: () => void;
  compareCvA: CVDocument | null;
  compareCvB: CVDocument | null;
  deleteTarget: CVDocument | null;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  deleting: boolean;
}

export function CvsOverlays({
  compareOpen,
  onCloseCompare,
  compareCvA,
  compareCvB,
  deleteTarget,
  onCloseDelete,
  onConfirmDelete,
  deleting,
}: CvsOverlaysProps) {
  const { t } = useI18n();

  return (
    <>
      <CompareCVsModal
        open={compareOpen}
        onClose={onCloseCompare}
        cvA={compareCvA}
        cvB={compareCvB}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={onCloseDelete}
        onConfirm={onConfirmDelete}
        title={t('cvs.confirmDeleteTitle')}
        description={
          deleteTarget
            ? t('cvs.confirmDeleteBody', { title: deleteTarget.title })
            : ''
        }
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        loading={deleting}
      />
    </>
  );
}
