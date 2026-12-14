import * as React from 'react';
import { useSearchParams } from 'react-router';
import { SectionTabBar } from '@/components/layout';
import { ErrorBanner } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ApplicationsCommandBar } from './applications-command-bar';
import { ApplicationsDesktopTable } from './applications-desktop-table';
import { ApplicationsEmptyView } from './applications-empty-state';
import { ApplicationsHeaderKpi } from './applications-header-kpi';
import { ApplicationsLoadingSkeleton } from './applications-loading-skeleton';
import { ApplicationsMobileList } from './applications-mobile-list';
import { ApplicationsOverlays } from './applications-overlays';
import { KanbanBoard } from './kanban-board';
import { useApplicationsActions } from './use-applications-actions';
import { useApplicationsData } from './use-applications-data';
import { useApplicationsDnd } from './use-applications-dnd';

const VIEW_MODE_KEY = 'ateliercv:applications:viewMode';

export function ApplicationsClient() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewModeState] = React.useState<'board' | 'table'>(() => {
    try {
      return window.localStorage.getItem(VIEW_MODE_KEY) === 'table' ? 'table' : 'board';
    } catch {
      return 'board';
    }
  });
  const setViewMode = React.useCallback((next: 'board' | 'table') => {
    setViewModeState(next);
    try { window.localStorage.setItem(VIEW_MODE_KEY, next); } catch { /* ignore */ }
  }, []);

  const data = useApplicationsData();
  const dnd = useApplicationsDnd(data.applications, data.handleQuickStatusChange);
  const actions = useApplicationsActions({
    sortedColumns: data.sortedColumns,
    setApplications: data.setApplications,
  });

  React.useEffect(() => {
    if (data.loading || searchParams.get('new') !== '1') return;
    const prefillCvId = searchParams.get('cvId')?.trim() || '';
    actions.openCreateDrawer(data.sortedColumns[0]?.id ?? 'saved', {
      cvId: prefillCvId,
    });
    setSearchParams({}, { replace: true });
  }, [data.loading, data.sortedColumns, searchParams, setSearchParams, actions]);

  if (data.loading) return <ApplicationsLoadingSkeleton />;

  if (data.loadError) {
    return (
      <ErrorBanner
        title={t('applications.loadErrorTitle')}
        message={data.loadError}
        onRetry={data.fetchAll}
        retryLabel={t('common.retry')}
      />
    );
  }

  return (
    <div className="w-full space-y-3">
      <ApplicationsHeaderKpi
        viewMode={viewMode}
        kpis={data.kpis}
        onChangeViewMode={setViewMode}
        onOpenColumnManager={() => actions.openColumnManager(false)}
        onOpenCreateDrawer={() => actions.openCreateDrawer()}
      />

      <SectionTabBar
        ariaLabel={t('applications.sectionTabsAria')}
        items={[
          { id: 'board', label: t('applications.tabBoard'), to: '/applications', active: true },
          { id: 'tools', label: t('applications.tabTools'), to: '/tools', active: false },
        ]}
      />

      <ApplicationsCommandBar
        quickUrl={actions.quickUrl}
        quickUrlError={actions.quickUrlError}
        quickExtracting={actions.quickExtracting}
        hasApplications={data.applications.length > 0}
        searchQuery={data.searchQuery}
        columnFilter={data.columnFilter}
        sortedColumns={data.sortedColumns}
        onChangeQuickUrl={(val) => {
          actions.setQuickUrl(val);
          if (actions.quickUrlError) actions.setQuickUrlError(undefined);
        }}
        onSubmitQuickExtract={actions.handleQuickExtractSubmit}
        onChangeSearch={data.setSearchQuery}
        onChangeColumnFilter={data.setColumnFilter}
      />

      {data.applications.length === 0 ? (
        <ApplicationsEmptyView
          mode="none"
          onCreate={() => actions.openCreateDrawer()}
          onClearFilters={() => {}}
        />
      ) : data.filteredApplications.length === 0 ? (
        <ApplicationsEmptyView
          mode="no-match"
          onCreate={() => actions.openCreateDrawer()}
          onClearFilters={() => {
            data.setSearchQuery('');
            data.setColumnFilter('all');
          }}
        />
      ) : viewMode === 'board' ? (
        <KanbanBoard
          sortedColumns={data.sortedColumns}
          filteredApplications={data.filteredApplications}
          cvMap={data.cvMap}
          letterMap={data.letterMap}
          analysisMap={data.analysisMap}
          dragAppId={dnd.dragAppId}
          dragOverColId={dnd.dragOverColId}
          onCardDragStart={dnd.handleCardDragStart}
          onCardDragEnd={dnd.handleCardDragEnd}
          onColumnDragOver={dnd.handleColumnDragOver}
          onColumnDragLeave={(colId) =>
            dnd.setDragOverColId((prev) => (prev === colId ? null : prev))
          }
          onColumnDrop={dnd.handleColumnDrop}
          onOpenCreateInColumn={(colId) => actions.openCreateDrawer(colId)}
          onOpenColumnManagerAdd={() => actions.openColumnManager(true)}
          onOpenDossier={actions.openEditDrawer}
          onQuickStatusChange={data.handleQuickStatusChange}
          onRequestDelete={actions.setDeleteTarget}
        />
      ) : (
        <>
          <ApplicationsDesktopTable
            filteredApplications={data.filteredApplications}
            sortedColumns={data.sortedColumns}
            cvMap={data.cvMap}
            letterMap={data.letterMap}
            analysisMap={data.analysisMap}
            onOpenDossier={actions.openEditDrawer}
            onQuickStatusChange={data.handleQuickStatusChange}
            onRequestDelete={actions.setDeleteTarget}
          />
          <ApplicationsMobileList
            filteredApplications={data.filteredApplications}
            sortedColumns={data.sortedColumns}
            cvMap={data.cvMap}
            letterMap={data.letterMap}
            analysisMap={data.analysisMap}
            onOpenDossier={actions.openEditDrawer}
            onQuickStatusChange={data.handleQuickStatusChange}
            onRequestDelete={actions.setDeleteTarget}
          />
        </>
      )}

      <ApplicationsOverlays
        drawerOpen={actions.drawerOpen}
        onCloseDrawer={() => actions.setDrawerOpen(false)}
        editingApp={actions.editingApp}
        drawerInitialDraft={actions.drawerInitialDraft}
        drawerPartialNotice={actions.drawerPartialNotice}
        sortedColumns={data.sortedColumns}
        cvs={data.cvs}
        coverLetters={data.coverLetters}
        analyses={data.analyses}
        onSaved={data.handleApplicationSaved}
        onRequestDelete={(app) => actions.setDeleteTarget(app)}
        columnModalOpen={actions.columnModalOpen}
        onCloseColumnModal={() => actions.setColumnModalOpen(false)}
        applications={data.applications}
        columnModalFocusAdd={actions.columnModalFocusAdd}
        onColumnsUpdated={data.handleColumnsUpdated}
        deleteTarget={actions.deleteTarget}
        onCloseDelete={() => actions.setDeleteTarget(null)}
        onConfirmDelete={actions.handleConfirmDelete}
        deleting={actions.deleting}
      />
    </div>
  );
}
