import * as React from 'react';
import { useNavigate } from 'react-router';
import { FilePlus2, FileText, Search } from 'lucide-react';
import { Button, EmptyState, ErrorBanner } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { CvsCard } from './cvs-card';
import { CvsCompareBar } from './cvs-compare-bar';
import { CvsFilterBar } from './cvs-filter-bar';
import { CvsLoadingSkeleton, CvsOverlays } from './cvs-overlays';
import { useCvsActions, type UseCvsControlledState } from './use-cvs-actions';
import { useCvsFilters } from './use-cvs-filters';

export interface CVsClientProps {
  embedded?: boolean;
  controlledState?: UseCvsControlledState;
}

export function CVsClient({ embedded = false, controlledState }: CVsClientProps) {
  const navigate = useNavigate();
  const { t } = useI18n();

  const [selectedForCompare, setSelectedForCompare] = React.useState<string[]>([]);
  const [compareOpen, setCompareOpen] = React.useState(false);

  const handleDeletedId = React.useCallback((id: string) => {
    setSelectedForCompare((prev) => prev.filter((item) => item !== id));
  }, []);

  const {
    cvs,
    loading,
    loadError,
    busyId,
    deleteTarget,
    setDeleteTarget,
    deleting,
    loadCvs,
    handleDuplicate,
    handleExport,
    handleDelete,
    handleOpenPersonProfile,
  } = useCvsActions(handleDeletedId, controlledState);

  const filters = useCvsFilters(cvs);

  const toggleCompareSelection = (id: string) => {
    setSelectedForCompare((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1]!, id];
      return [...prev, id];
    });
  };

  const compareCvA = cvs.find((c) => c.id === selectedForCompare[0]) ?? null;
  const compareCvB = cvs.find((c) => c.id === selectedForCompare[1]) ?? null;

  if (loading) return <CvsLoadingSkeleton />;

  if (loadError) {
    return (
      <ErrorBanner
        title={t('cvs.loadErrorTitle')}
        message={loadError}
        onRetry={() => void loadCvs()}
        retryLabel={t('common.retry')}
      />
    );
  }

  return (
    <div className="space-y-4">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)] tabular-nums">
              {t('cvs.title')} ({cvs.length})
            </h1>
            <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
              {t('cvs.subtitle')}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/create')}
            leftIcon={<FilePlus2 className="h-4 w-4" aria-hidden="true" />}
          >
            {t('cvs.newCv')}
          </Button>
        </div>
      )}

      {cvs.length > 0 && (
        <>
          <CvsFilterBar filters={filters} />
          <CvsCompareBar
            selectedCount={selectedForCompare.length}
            compareCvA={compareCvA}
            compareCvB={compareCvB}
            onClear={() => setSelectedForCompare([])}
            onOpenCompare={() => setCompareOpen(true)}
          />
        </>
      )}

      {cvs.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          title={t('cvs.emptyTitle')}
          description={t('cvs.emptyBody')}
          action={
            <Button
              variant="primary"
              onClick={() => navigate('/create')}
              leftIcon={<FilePlus2 className="h-4 w-4" aria-hidden="true" />}
            >
              {t('cvs.newCv')}
            </Button>
          }
        />
      ) : filters.filteredCvs.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" aria-hidden="true" />}
          title={t('cvs.noMatchingTitle')}
          description={t('cvs.noMatchingBody')}
          action={
            <Button variant="outline" onClick={filters.resetAllFilters}>
              {t('cvs.resetFilters')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filters.filteredCvs.map((cv) => (
            <CvsCard
              key={cv.id}
              cv={cv}
              totalCvsCount={cvs.length}
              hasMultiplePeople={filters.hasMultiplePeople}
              isSelected={selectedForCompare.includes(cv.id)}
              showCompareToggle={selectedForCompare.length >= 1 && cvs.length >= 2}
              isBusy={busyId === cv.id}
              onToggleCompare={toggleCompareSelection}
              onExport={(item, format) => void handleExport(item, format)}
              onDuplicate={(item) => void handleDuplicate(item)}
              onOpenPersonProfile={(cvId, profileId) => void handleOpenPersonProfile(cvId, profileId)}
              onRequestDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <CvsOverlays
        compareOpen={compareOpen}
        onCloseCompare={() => setCompareOpen(false)}
        compareCvA={compareCvA}
        compareCvB={compareCvB}
        deleteTarget={deleteTarget}
        onCloseDelete={() => setDeleteTarget(null)}
        onConfirmDelete={() => void handleDelete()}
        deleting={deleting}
      />
    </div>
  );
}
