import type * as React from 'react';
import { ArrowRight, Globe, Search } from 'lucide-react';
import type { ApplicationPipelineColumn } from '@/types';
import { Button, Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { getColumnDisplayLabel } from './column-helpers';

export interface ApplicationsCommandBarProps {
  quickUrl: string;
  quickUrlError?: string;
  quickExtracting: boolean;
  hasApplications: boolean;
  searchQuery: string;
  columnFilter: string;
  sortedColumns: ApplicationPipelineColumn[];
  onChangeQuickUrl: (value: string) => void;
  onSubmitQuickExtract: (event: React.FormEvent) => void;
  onChangeSearch: (value: string) => void;
  onChangeColumnFilter: (value: string) => void;
}

export function ApplicationsCommandBar({
  quickUrl,
  quickUrlError,
  quickExtracting,
  hasApplications,
  searchQuery,
  columnFilter,
  sortedColumns,
  onChangeQuickUrl,
  onSubmitQuickExtract,
  onChangeSearch,
  onChangeColumnFilter,
}: ApplicationsCommandBarProps) {
  const { t } = useI18n();

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-2">
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-2">
        <form
          noValidate
          onSubmit={onSubmitQuickExtract}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 min-w-0"
        >
          <div className="flex-1 min-w-0">
            <Input
              aria-label={t('applications.quickUrlAria')}
              type="url"
              placeholder={t('applications.quickUrlPlaceholder')}
              value={quickUrl}
              disabled={quickExtracting}
              leftAddon={
                <Globe className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
              }
              className="sm:min-h-[34px] text-[16px] sm:text-[13px]"
              onChange={(e) => onChangeQuickUrl(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            loading={quickExtracting}
            disabled={!quickUrl.trim()}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-full sm:w-auto shrink-0 px-3.5 text-[13px]"
          >
            {quickExtracting
              ? t('applications.extractingButton')
              : t('applications.extractButton')}
          </Button>
        </form>

        {hasApplications && (
          <>
            <div
              className="hidden xl:block h-6 w-px bg-[var(--border-hairline)] shrink-0"
              aria-hidden="true"
            />
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 xl:w-[430px] shrink-0">
              <div className="flex-1 min-w-0">
                <Input
                  aria-label={t('common.search')}
                  placeholder={t('applications.searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => onChangeSearch(e.target.value)}
                  leftAddon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
                  className="sm:min-h-[34px] text-[16px] sm:text-[13px]"
                />
              </div>
              <div className="sm:w-44 shrink-0">
                <Select
                  aria-label={t('applications.filterColumnAria')}
                  value={columnFilter}
                  onChange={(e) => onChangeColumnFilter(e.target.value)}
                  className="text-[16px] sm:text-[13px]"
                  options={[
                    { value: 'all', label: t('applications.allColumns') },
                    ...sortedColumns.map((col) => ({
                      value: col.id,
                      label: getColumnDisplayLabel(col, t),
                    })),
                  ]}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {quickUrlError && (
        <p
          role="alert"
          className="mt-1.5 px-1 text-[12px] font-medium text-[var(--semantic-danger)]"
        >
          {quickUrlError}
        </p>
      )}
    </div>
  );
}
