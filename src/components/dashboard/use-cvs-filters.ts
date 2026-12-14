import * as React from 'react';
import type { CVDocument } from '@/types';
import { useI18n } from '@/lib/i18n';
import {
  buildPersonOptions,
  buildTemplateOptions,
  type CvDemoFilter,
  type CvSortBy,
  filterAndSortCvs,
} from './cvs-filter-utils';

export function useCvsFilters(cvs: CVDocument[]) {
  const { t } = useI18n();

  const [searchQuery, setSearchQuery] = React.useState('');
  const [personFilter, setPersonFilter] = React.useState('all');
  const [templateFilter, setTemplateFilter] = React.useState('all');
  const [demoFilter, setDemoFilter] = React.useState<CvDemoFilter>('all');
  const [sortBy, setSortBy] = React.useState<CvSortBy>('updated-desc');
  const [filtersOpen, setFiltersOpen] = React.useState(false);

  const personOptions = React.useMemo(
    () => buildPersonOptions(cvs, t('cvs.allPeople')),
    [cvs, t],
  );
  const templateOptions = React.useMemo(
    () => buildTemplateOptions(cvs, t('cvs.allTemplates')),
    [cvs, t],
  );

  const hasMultiplePeople = personOptions.length > 2;
  const hasMultipleTemplates = templateOptions.length > 2;
  const hasDemoAndMine = React.useMemo(
    () => cvs.some((c) => Boolean(c.isDemo)) && cvs.some((c) => !c.isDemo),
    [cvs],
  );
  const hasExtraFilters = hasMultiplePeople || hasMultipleTemplates || hasDemoAndMine;
  const activeExtraFilterCount =
    (hasMultiplePeople && personFilter !== 'all' ? 1 : 0) +
    (hasMultipleTemplates && templateFilter !== 'all' ? 1 : 0) +
    (hasDemoAndMine && demoFilter !== 'all' ? 1 : 0);

  React.useEffect(() => {
    if (!hasMultiplePeople || !personOptions.some((opt) => opt.value === personFilter)) {
      if (personFilter !== 'all') setPersonFilter('all');
    }
    if (!hasMultipleTemplates || !templateOptions.some((opt) => opt.value === templateFilter)) {
      if (templateFilter !== 'all') setTemplateFilter('all');
    }
    if (!hasDemoAndMine && demoFilter !== 'all') setDemoFilter('all');
    if (!hasExtraFilters) setFiltersOpen(false);
  }, [
    hasMultiplePeople,
    hasMultipleTemplates,
    hasDemoAndMine,
    hasExtraFilters,
    personFilter,
    templateFilter,
    demoFilter,
    personOptions,
    templateOptions,
  ]);

  const filteredCvs = React.useMemo(
    () =>
      filterAndSortCvs(cvs, {
        searchQuery,
        personFilter,
        templateFilter,
        demoFilter,
        sortBy,
      }),
    [cvs, searchQuery, personFilter, templateFilter, demoFilter, sortBy],
  );

  const resetExtraFilters = React.useCallback(() => {
    setPersonFilter('all');
    setTemplateFilter('all');
    setDemoFilter('all');
  }, []);

  const resetAllFilters = React.useCallback(() => {
    setSearchQuery('');
    resetExtraFilters();
  }, [resetExtraFilters]);

  return {
    searchQuery,
    setSearchQuery,
    personFilter,
    setPersonFilter,
    templateFilter,
    setTemplateFilter,
    demoFilter,
    setDemoFilter,
    sortBy,
    setSortBy,
    filtersOpen,
    setFiltersOpen,
    personOptions,
    templateOptions,
    hasMultiplePeople,
    hasMultipleTemplates,
    hasDemoAndMine,
    hasExtraFilters,
    activeExtraFilterCount,
    filteredCvs,
    resetExtraFilters,
    resetAllFilters,
  };
}

export type CvsFiltersState = ReturnType<typeof useCvsFilters>;
