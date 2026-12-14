import {
  Award,
  Briefcase,
  Columns3,
  Link2,
  Plus,
  SlidersHorizontal,
  Table2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';

export interface ApplicationsKpiSummary {
  total: number;
  active: number;
  interviewing: number;
  offers: number;
  connectedDocs: number;
}

export interface ApplicationsHeaderKpiProps {
  viewMode: 'board' | 'table';
  kpis: ApplicationsKpiSummary;
  onChangeViewMode: (mode: 'board' | 'table') => void;
  onOpenColumnManager: () => void;
  onOpenCreateDrawer: () => void;
}

export function ApplicationsHeaderKpi({
  viewMode,
  kpis,
  onChangeViewMode,
  onOpenColumnManager,
  onOpenCreateDrawer,
}: ApplicationsHeaderKpiProps) {
  const { t } = useI18n();

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] pb-3">
        <div className="min-w-0">
          <h1 className="font-display text-[22px] sm:text-[25px] font-semibold tracking-tight leading-tight text-[var(--ink-primary)]">
            {t('applications.title')}
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)] sm:truncate">
            {t('applications.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label={t('applications.viewModeAria')}
            className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('board')}
              aria-pressed={viewMode === 'board'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 min-h-[40px] sm:min-h-[30px] text-[12.5px] font-medium transition-colors duration-150',
                viewMode === 'board'
                  ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)] shadow-[var(--shadow-tile)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              )}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('applications.viewKanban')}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 min-h-[40px] sm:min-h-[30px] text-[12.5px] font-medium transition-colors duration-150',
                viewMode === 'table'
                  ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)] shadow-[var(--shadow-tile)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              )}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('applications.viewTable')}</span>
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenColumnManager}
            leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('applications.manageColumns')}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onOpenCreateDrawer}
            leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('applications.newApplication')}
          </Button>
        </div>
      </div>

      <section
        aria-label={t('applications.kpiAria')}
        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3.5 py-2 flex flex-wrap items-center gap-x-4 gap-y-1.5"
      >
        <div className="inline-flex items-center gap-2 text-[12.5px]">
          <Briefcase className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
          <span className="text-[var(--ink-muted)]">{t('applications.kpiTotal')}</span>
          <span className="tabular-nums font-semibold text-[14px] text-[var(--ink-primary)]">
            {kpis.total}
          </span>
        </div>

        <div className="hidden sm:block h-3.5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

        <div className="inline-flex items-center gap-2 text-[12.5px]">
          <TrendingUp className="h-3.5 w-3.5 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
          <span className="text-[var(--ink-muted)]">{t('applications.kpiActive')}</span>
          <span className="tabular-nums font-semibold text-[14px] text-[var(--ink-primary)]">
            {kpis.active}
          </span>
        </div>

        <div className="hidden sm:block h-3.5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

        <div className="inline-flex items-center gap-2 text-[12.5px]">
          <Users className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
          <span className="text-[var(--ink-muted)]">{t('applications.kpiInterviewing')}</span>
          <span className="tabular-nums font-semibold text-[14px] text-[var(--ink-primary)]">
            {kpis.interviewing}
          </span>
        </div>

        <div className="hidden sm:block h-3.5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

        <div className="inline-flex items-center gap-2 text-[12.5px]">
          <Award className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
          <span className="text-[var(--ink-muted)]">{t('applications.kpiOffers')}</span>
          <span className="tabular-nums font-semibold text-[14px] text-[var(--ink-primary)]">
            {kpis.offers}
          </span>
        </div>

        <div className="hidden sm:block h-3.5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

        <div className="inline-flex items-center gap-2 text-[12.5px]">
          <Link2 className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
          <span className="text-[var(--ink-muted)]">{t('applications.kpiConnectedDocs')}</span>
          <span className="tabular-nums font-semibold text-[14px] text-[var(--ink-primary)]">
            {kpis.connectedDocs}
          </span>
        </div>
      </section>
    </>
  );
}
