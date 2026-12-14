import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Badge, Button, Card, Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CvDemoFilter, CvSortBy } from './cvs-filter-utils';
import type { CvsFiltersState } from './use-cvs-filters';

interface CvsFilterBarProps {
  filters: CvsFiltersState;
}

export function CvsFilterBar({ filters }: CvsFilterBarProps) {
  const { t } = useI18n();

  return (
    <Card surface="tray" padding="sm" className="space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="flex-1 min-w-0">
          <Input
            aria-label={t('common.search')}
            placeholder={t('cvs.searchPlaceholder')}
            value={filters.searchQuery}
            onChange={(e) => filters.setSearchQuery(e.target.value)}
            leftAddon={<Search className="h-4 w-4" aria-hidden="true" />}
          />
        </div>
        <div className="sm:w-52 shrink-0">
          <Select
            aria-label={t('cvs.sortAria')}
            value={filters.sortBy}
            onChange={(e) => filters.setSortBy(e.target.value as CvSortBy)}
            options={[
              { value: 'updated-desc', label: t('cvs.sortRecent') },
              { value: 'updated-asc', label: t('cvs.sortOldest') },
              { value: 'ats', label: t('cvs.sortAts') },
              { value: 'title', label: t('cvs.sortTitle') },
            ]}
          />
        </div>
        {filters.hasExtraFilters && (
          <Button
            type="button"
            variant="outline"
            size="md"
            aria-expanded={filters.filtersOpen}
            onClick={() => filters.setFiltersOpen((prev) => !prev)}
            leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
            className="shrink-0"
          >
            <span>{t('common.moreFilters')}</span>
            {filters.activeExtraFilterCount > 0 && (
              <Badge tone="accent" className="tabular-nums">
                {filters.activeExtraFilterCount}
              </Badge>
            )}
          </Button>
        )}
      </div>

      {filters.hasExtraFilters && filters.filtersOpen && (
        <div className="pt-2.5 border-t border-[var(--border-hairline)] space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {filters.hasMultiplePeople && (
              <Select
                aria-label={t('cvs.filterByPersonAria')}
                value={filters.personFilter}
                onChange={(e) => filters.setPersonFilter(e.target.value)}
                options={filters.personOptions}
              />
            )}
            {filters.hasMultipleTemplates && (
              <Select
                aria-label={t('common.filter')}
                value={filters.templateFilter}
                onChange={(e) => filters.setTemplateFilter(e.target.value)}
                options={filters.templateOptions}
              />
            )}
            {filters.hasDemoAndMine && (
              <Select
                aria-label={t('common.filter')}
                value={filters.demoFilter}
                onChange={(e) => filters.setDemoFilter(e.target.value as CvDemoFilter)}
                options={[
                  { value: 'all', label: t('cvs.allWorkspaces') },
                  { value: 'mine', label: t('cvs.myCvsOnly') },
                  { value: 'demo', label: t('cvs.demoCvsOnly') },
                ]}
              />
            )}
          </div>
          {filters.activeExtraFilterCount > 0 && (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={filters.resetExtraFilters}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t('common.reset')}
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
