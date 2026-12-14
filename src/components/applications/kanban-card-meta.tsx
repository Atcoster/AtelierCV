import {
  Banknote,
  Calendar,
  Clock,
  MapPin,
  Pencil,
  Trash2,
  UserRound,
} from 'lucide-react';
import type { JobApplication } from '@/types';
import { Select } from '@/components/ui';
import { formatShortDate } from '@/components/dashboard/formatters';
import { useI18n } from '@/lib/i18n';

export function KanbanCardMeta({ app }: { app: JobApplication }) {
  const { locale, t } = useI18n();
  const hasMeta =
    app.location || app.salaryRange || app.appliedAt || app.followUpAt;

  return (
    <>
      {hasMeta && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--ink-secondary)]">
          {app.location && (
            <span className="inline-flex items-center gap-1 min-w-0 truncate">
              <MapPin className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
              <span className="truncate">{app.location}</span>
            </span>
          )}
          {app.salaryRange && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Banknote className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
              <span>{app.salaryRange}</span>
            </span>
          )}
          {app.appliedAt && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
              <span>{formatShortDate(app.appliedAt, locale)}</span>
            </span>
          )}
          {app.followUpAt && (
            <span className="inline-flex items-center gap-1 tabular-nums text-[var(--semantic-warning)]">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {t('applications.followUpDateShort', {
                  date: formatShortDate(app.followUpAt, locale),
                })}
              </span>
            </span>
          )}
        </div>
      )}

      {(app.nextStep || app.recruiterName) && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-2 space-y-1 text-[12px]">
          {app.nextStep && (
            <p className="text-[var(--ink-primary)] line-clamp-2">
              <span className="font-semibold text-[var(--accent-fg)]">
                {t('applications.nextStepPrefix')}{' '}
              </span>
              {app.nextStep}
            </p>
          )}
          {app.recruiterName && (
            <p className="inline-flex items-center gap-1 text-[var(--ink-secondary)] truncate max-w-full">
              <UserRound className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
              <span className="truncate">{app.recruiterName}</span>
            </p>
          )}
        </div>
      )}
    </>
  );
}

export function KanbanCardFooter({
  app,
  stageOptions,
  onQuickStatusChange,
  onOpenDossier,
  onRequestDelete,
}: {
  app: JobApplication;
  stageOptions: Array<{ value: string; label: string }>;
  onQuickStatusChange: (app: JobApplication, nextStatus: string) => void;
  onOpenDossier: (app: JobApplication) => void;
  onRequestDelete: (app: JobApplication) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
      <div className="min-w-0 max-w-[170px] flex-1">
        <Select
          aria-label={t('applications.changeStatusAria', {
            company: app.companyName,
            role: app.roleTitle,
          })}
          value={app.status}
          options={stageOptions}
          onChange={(e) => onQuickStatusChange(app, e.target.value)}
          className="sm:min-h-[32px] bg-[var(--bg-tray)] py-1 text-[16px] sm:text-[12px] font-medium"
        />
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          aria-label={t('applications.editAppAria', {
            role: app.roleTitle,
            company: app.companyName,
          })}
          onClick={() => onOpenDossier(app)}
          className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)] transition-colors duration-150"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={t('applications.deleteAppAria', {
            role: app.roleTitle,
            company: app.companyName,
          })}
          onClick={() => onRequestDelete(app)}
          className="inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--semantic-danger-bg)] hover:text-[var(--semantic-danger)] transition-colors duration-150"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
