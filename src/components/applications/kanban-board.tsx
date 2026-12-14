import * as React from 'react';
import { Plus } from 'lucide-react';
import type {
  ApplicationPipelineColumn,
  CoverLetter,
  CVDocument,
  JobAnalysis,
  JobApplication,
} from '@/types';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import {
  COLUMN_TONE_DOT_CLASSES,
  getColumnDisplayLabel,
  MAX_PIPELINE_COLUMNS,
  resolveColumnIdForApp,
} from './column-helpers';
import { KanbanCard } from './kanban-card';

export interface KanbanBoardProps {
  sortedColumns: ApplicationPipelineColumn[];
  filteredApplications: JobApplication[];
  cvMap: Map<string, CVDocument>;
  letterMap: Map<string, CoverLetter>;
  analysisMap: Map<string, JobAnalysis>;
  dragAppId: string | null;
  dragOverColId: string | null;
  onCardDragStart: (event: React.DragEvent<HTMLDivElement>, appId: string) => void;
  onCardDragEnd: () => void;
  onColumnDragOver: (event: React.DragEvent<HTMLElement>, colId: string) => void;
  onColumnDragLeave: (colId: string) => void;
  onColumnDrop: (event: React.DragEvent<HTMLElement>, colId: string) => void;
  onOpenCreateInColumn: (colId: string) => void;
  onOpenColumnManagerAdd: () => void;
  onOpenDossier: (app: JobApplication) => void;
  onQuickStatusChange: (app: JobApplication, nextStatus: string) => void;
  onRequestDelete: (app: JobApplication) => void;
}

export function KanbanBoard({
  sortedColumns,
  filteredApplications,
  cvMap,
  letterMap,
  analysisMap,
  dragAppId,
  dragOverColId,
  onCardDragStart,
  onCardDragEnd,
  onColumnDragOver,
  onColumnDragLeave,
  onColumnDrop,
  onOpenCreateInColumn,
  onOpenColumnManagerAdd,
  onOpenDossier,
  onQuickStatusChange,
  onRequestDelete,
}: KanbanBoardProps) {
  const { t } = useI18n();

  const itemsByColumn = React.useMemo(() => {
    const grouped = new Map<string, JobApplication[]>();
    for (const col of sortedColumns) {
      grouped.set(col.id, []);
    }
    for (const app of filteredApplications) {
      const colId = resolveColumnIdForApp(app.status, sortedColumns);
      const list = grouped.get(colId);
      if (list) list.push(app);
    }
    return grouped;
  }, [filteredApplications, sortedColumns]);

  return (
    <div className="flex gap-4 overflow-x-auto overscroll-x-contain pb-4 items-start snap-x snap-mandatory sm:snap-none">
      {sortedColumns.map((col) => {
        const colTitle = getColumnDisplayLabel(col, t);
        const colItems = itemsByColumn.get(col.id) ?? [];
        const isDropTarget = dragOverColId === col.id && Boolean(dragAppId);

        return (
          <section
            key={col.id}
            aria-label={t('applications.columnAria', { title: colTitle })}
            onDragOver={(e) => onColumnDragOver(e, col.id)}
            onDragEnter={(e) => onColumnDragOver(e, col.id)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                onColumnDragLeave(col.id);
              }
            }}
            onDrop={(e) => onColumnDrop(e, col.id)}
            className={cn(
              'w-[min(310px,calc(100vw-3.5rem))] sm:w-[328px] shrink-0 snap-start rounded-xl border p-3 space-y-3 min-h-[320px] transition-colors duration-150',
              isDropTarget
                ? 'border-[var(--accent)] bg-[var(--accent-tint)]/45 ring-2 ring-[var(--accent)]/25'
                : 'border-[var(--border-hairline)] bg-[var(--bg-tray)]',
            )}
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={cn(
                    'h-2.5 w-2.5 shrink-0 rounded-full',
                    COLUMN_TONE_DOT_CLASSES[col.tone],
                  )}
                  aria-hidden="true"
                />
                <h2 className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                  {colTitle}
                </h2>
                <span className="tabular-nums rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                  {colItems.length}
                </span>
              </div>
              <button
                type="button"
                aria-label={t('applications.addToColumnAria', { title: colTitle })}
                onClick={() => onOpenCreateInColumn(col.id)}
                className="inline-flex h-11 w-11 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--bg-tile)] hover:text-[var(--ink-primary)] transition-colors duration-150"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isDropTarget && (
              <div className="rounded-lg border border-dashed border-[var(--accent)] bg-[var(--bg-tile)]/80 px-3 py-2 text-center text-[12px] font-medium text-[var(--accent-fg)]">
                {t('applications.dropHereHint', { title: colTitle })}
              </div>
            )}

            {colItems.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[var(--border-hairline)] px-3 py-8 text-center text-[12px] text-[var(--ink-muted)]">
                {t('applications.noAppsInColumn', { title: colTitle })}
              </p>
            ) : (
              <div className="space-y-2.5">
                {colItems.map((app) => (
                  <KanbanCard
                    key={app.id}
                    app={app}
                    columnId={col.id}
                    sortedColumns={sortedColumns}
                    linkedCv={app.cvId ? cvMap.get(app.cvId) : undefined}
                    linkedLetter={
                      app.coverLetterId ? letterMap.get(app.coverLetterId) : undefined
                    }
                    linkedAnalysis={
                      app.jobAnalysisId ? analysisMap.get(app.jobAnalysisId) : undefined
                    }
                    isDragging={dragAppId === app.id}
                    onDragStart={onCardDragStart}
                    onDragEnd={onCardDragEnd}
                    onOpenDossier={onOpenDossier}
                    onQuickStatusChange={onQuickStatusChange}
                    onRequestDelete={onRequestDelete}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}

      {sortedColumns.length < MAX_PIPELINE_COLUMNS && (
        <button
          type="button"
          onClick={onOpenColumnManagerAdd}
          className="w-[230px] shrink-0 snap-start min-h-[180px] rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-tray)]/70 p-4 flex flex-col items-center justify-center gap-2 text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:bg-[var(--accent-tint)]/35 hover:text-[var(--ink-primary)] transition-colors duration-150"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--accent-fg)]">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-[13.5px] font-semibold">
            {t('applications.addColumn')}
          </span>
        </button>
      )}
    </div>
  );
}
