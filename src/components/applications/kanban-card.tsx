import * as React from 'react';
import { ExternalLink, GripVertical } from 'lucide-react';
import type {
  ApplicationPipelineColumn,
  CoverLetter,
  CVDocument,
  JobAnalysis,
  JobApplication,
} from '@/types';
import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { LinkedDocsBadges, PriorityBadge } from './applications-shared-parts';
import {
  buildStageOptionsForStatus,
  getStatusDisplayLabel,
  getStatusTone,
} from './column-helpers';
import { isSafeHttpUrl } from './dossier-helpers';
import { KanbanCardFooter, KanbanCardMeta } from './kanban-card-meta';

export interface KanbanCardProps {
  app: JobApplication;
  columnId: string;
  sortedColumns: ApplicationPipelineColumn[];
  linkedCv?: CVDocument;
  linkedLetter?: CoverLetter;
  linkedAnalysis?: JobAnalysis;
  isDragging: boolean;
  onDragStart: (event: React.DragEvent<HTMLDivElement>, appId: string) => void;
  onDragEnd: () => void;
  onOpenDossier: (app: JobApplication) => void;
  onQuickStatusChange: (app: JobApplication, nextStatus: string) => void;
  onRequestDelete: (app: JobApplication) => void;
}

export const KanbanCard = React.memo(function KanbanCard({
  app,
  columnId,
  sortedColumns,
  linkedCv,
  linkedLetter,
  linkedAnalysis,
  isDragging,
  onDragStart,
  onDragEnd,
  onOpenDossier,
  onQuickStatusChange,
  onRequestDelete,
}: KanbanCardProps) {
  const { t } = useI18n();
  const stageOptions = buildStageOptionsForStatus(app.status, sortedColumns, t);
  const showLegacySubBadge = app.status !== columnId;

  return (
    <Card
      surface="tile"
      padding="sm"
      draggable
      onDragStart={(e) => onDragStart(e, app.id)}
      onDragEnd={onDragEnd}
      className={cn(
        'space-y-2.5 transition-opacity duration-150 hover:border-[var(--border-strong)]',
        isDragging && 'opacity-50',
      )}
    >
      <div className="flex items-start gap-2">
        <span
          aria-label={t('applications.dragCardAria', {
            role: app.roleTitle,
            company: app.companyName,
          })}
          className="mt-0.5 inline-flex shrink-0 cursor-grab active:cursor-grabbing text-[var(--ink-muted)] hover:text-[var(--ink-primary)] select-none"
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </span>

        <button
          type="button"
          onClick={() => onOpenDossier(app)}
          aria-label={t('applications.openDossierAria', {
            role: app.roleTitle,
            company: app.companyName,
          })}
          className="flex-1 min-w-0 text-left group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
        >
          <p className="text-[12px] font-medium text-[var(--ink-muted)] truncate">
            {app.companyName}
          </p>
          <h3 className="text-[14px] font-semibold text-[var(--ink-primary)] leading-snug group-hover:text-[var(--accent-fg)] transition-colors duration-150">
            {app.roleTitle}
          </h3>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <PriorityBadge priority={app.priority} />
          {app.jobUrl && isSafeHttpUrl(app.jobUrl) && (
            <a
              href={app.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('applications.openJobPostingAria', {
                company: app.companyName,
              })}
              className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--bg-tray)] hover:text-[var(--accent-fg)] transition-colors duration-150"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {showLegacySubBadge && (
        <div>
          <Badge
            tone={getStatusTone(app.status, sortedColumns)}
            className="text-[11px] px-2 py-0"
          >
            {getStatusDisplayLabel(app.status, sortedColumns, t)}
          </Badge>
        </div>
      )}

      <KanbanCardMeta app={app} />

      <LinkedDocsBadges
        app={app}
        linkedCv={linkedCv}
        linkedLetter={linkedLetter}
        linkedAnalysis={linkedAnalysis}
        variant="card"
        onOpenDossier={onOpenDossier}
      />

      {app.notes && !app.nextStep && (
        <p className="line-clamp-2 text-[12px] text-[var(--ink-secondary)]">{app.notes}</p>
      )}

      <KanbanCardFooter
        app={app}
        stageOptions={stageOptions}
        onQuickStatusChange={onQuickStatusChange}
        onOpenDossier={onOpenDossier}
        onRequestDelete={onRequestDelete}
      />
    </Card>
  );
});
