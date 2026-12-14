import { RotateCcw, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { TEMPLATE_CATEGORIES, TEMPLATES, type TemplateCategory } from '@/lib/templates';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Badge, Button, Input, Tabs } from '@/components/ui';
import type { ActiveFilterChip, VisualStyleFilter } from './gallery-filters';
import { TemplatesFilterDrawer } from './gallery-filter-drawer';
import { CATEGORY_MESSAGE_KEY, getTemplateGalleryCopy } from './template-i18n';

export interface TemplatesFilterBarProps {
  category: 'all' | TemplateCategory;
  onCategoryChange: (cat: 'all' | TemplateCategory) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  customTemplatesCount: number;
  myCustomOnly: boolean;
  onToggleMyCustomOnly: () => void;
  filtersOpen: boolean;
  onToggleFiltersOpen: () => void;
  hiddenActiveChips: ActiveFilterChip[];
  shownCount: number;
  totalCount: number;
  jobRole: string;
  onJobRoleChange: (role: string) => void;
  visualStyle: VisualStyleFilter;
  visualStyleOptions: Array<{ id: VisualStyleFilter; label: string }>;
  onSelectVisualStyle: (style: VisualStyleFilter) => void;
  atsHighestOnly: boolean;
  onAtsHighestOnlyChange: (val: boolean) => void;
  favoritesOnly: boolean;
  favoritesCount: number;
  onFavoritesOnlyChange: (val: boolean) => void;
  photoFriendlyOnly: boolean;
  onPhotoFriendlyOnlyChange: (val: boolean) => void;
  hasAnyActiveFilter: boolean;
  onResetFilters: () => void;
}

export function TemplatesFilterBar(props: TemplatesFilterBarProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5">
      <Tabs
        scrollable
        ariaLabel={copy.categoriesAria}
        value={props.category}
        onChange={(val) => props.onCategoryChange(val as 'all' | TemplateCategory)}
        items={TEMPLATE_CATEGORIES.map((cat) => ({
          id: cat.id,
          label: t(CATEGORY_MESSAGE_KEY[cat.id]),
          badge:
            cat.id === 'all'
              ? TEMPLATES.length
              : cat.id === 'premium'
                ? TEMPLATES.filter((tpl) => tpl.tier === 'premium' || tpl.category === 'premium')
                    .length
                : TEMPLATES.filter((tpl) => tpl.category === cat.id).length,
        }))}
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[200px]">
          <Input
            aria-label={copy.searchAria}
            placeholder={t('templates.searchPlaceholder')}
            value={props.searchQuery}
            onChange={(e) => props.onSearchQueryChange(e.target.value)}
            leftAddon={<Search className="h-4 w-4" aria-hidden="true" />}
          />
        </div>

        {(props.customTemplatesCount > 0 || props.myCustomOnly) && (
          <button
            type="button"
            aria-pressed={props.myCustomOnly}
            onClick={props.onToggleMyCustomOnly}
            className={cn(
              'inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg border px-3 text-[12.5px] font-medium transition-colors duration-150 tabular-nums shrink-0',
              'focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
              props.myCustomOnly
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--accent)]/35 bg-[var(--accent-tint)] text-[var(--accent-fg)] hover:border-[var(--accent)]',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t('templates.myAiTemplatesCount', { count: props.customTemplatesCount })}
          </button>
        )}

        <Button
          type="button"
          variant="outline"
          size="md"
          aria-expanded={props.filtersOpen}
          onClick={props.onToggleFiltersOpen}
          leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
          className="shrink-0"
        >
          <span>{t('common.moreFilters')}</span>
          {props.hiddenActiveChips.length > 0 && (
            <Badge tone="accent" className="tabular-nums">
              {props.hiddenActiveChips.length}
            </Badge>
          )}
        </Button>

        <span className="text-[12.5px] text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
          {copy.showingLabel}{' '}
          <strong className="text-[var(--ink-primary)]">{props.shownCount}</strong> /{' '}
          {props.totalCount}
        </span>
      </div>

      {props.hiddenActiveChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
          {props.hiddenActiveChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.onClear}
              aria-label={`${t('common.remove')}: ${chip.label}`}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-tint)] px-2.5 min-h-[44px] sm:min-h-[26px] text-[12px] font-medium text-[var(--accent-fg)] hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={props.onResetFilters}
            leftIcon={<RotateCcw className="h-3 w-3" aria-hidden="true" />}
          >
            {t('common.reset')}
          </Button>
        </div>
      )}

      {props.filtersOpen && (
        <TemplatesFilterDrawer
          jobRole={props.jobRole}
          onJobRoleChange={props.onJobRoleChange}
          visualStyle={props.visualStyle}
          visualStyleOptions={props.visualStyleOptions}
          onSelectVisualStyle={props.onSelectVisualStyle}
          myCustomOnly={props.myCustomOnly}
          atsHighestOnly={props.atsHighestOnly}
          onAtsHighestOnlyChange={props.onAtsHighestOnlyChange}
          favoritesOnly={props.favoritesOnly}
          favoritesCount={props.favoritesCount}
          onFavoritesOnlyChange={props.onFavoritesOnlyChange}
          photoFriendlyOnly={props.photoFriendlyOnly}
          onPhotoFriendlyOnlyChange={props.onPhotoFriendlyOnlyChange}
          hasAnyActiveFilter={props.hasAnyActiveFilter}
          onResetFilters={props.onResetFilters}
        />
      )}
    </div>
  );
}
