import { RotateCcw } from 'lucide-react';
import { JOB_ROLE_FILTERS } from '@/lib/templates';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Button, Select, Switch } from '@/components/ui';
import type { VisualStyleFilter } from './gallery-filters';
import { getLocalizedJobRole, getTemplateGalleryCopy } from './template-i18n';

export interface TemplatesFilterDrawerProps {
  jobRole: string;
  onJobRoleChange: (role: string) => void;
  visualStyle: VisualStyleFilter;
  visualStyleOptions: Array<{ id: VisualStyleFilter; label: string }>;
  onSelectVisualStyle: (style: VisualStyleFilter) => void;
  myCustomOnly: boolean;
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

export function TemplatesFilterDrawer({
  jobRole,
  onJobRoleChange,
  visualStyle,
  visualStyleOptions,
  onSelectVisualStyle,
  myCustomOnly,
  atsHighestOnly,
  onAtsHighestOnlyChange,
  favoritesOnly,
  favoritesCount,
  onFavoritesOnlyChange,
  photoFriendlyOnly,
  onPhotoFriendlyOnlyChange,
  hasAnyActiveFilter,
  onResetFilters,
}: TemplatesFilterDrawerProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  return (
    <div className="pt-2.5 border-t border-[var(--border-hairline)] space-y-2.5">
      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-3 items-center">
        <Select
          aria-label={copy.roleAria}
          value={jobRole}
          onChange={(e) => onJobRoleChange(e.target.value)}
          options={[
            { value: 'all', label: copy.allJobRoles },
            ...JOB_ROLE_FILTERS.map((role) => ({
              value: role,
              label: getLocalizedJobRole(role, locale),
            })),
          ]}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] font-medium text-[var(--ink-muted)] mr-1">
            {copy.layoutStyleLabel}
          </span>
          {visualStyleOptions.map((item) => {
            const active = !myCustomOnly && visualStyle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectVisualStyle(item.id)}
                className={cn(
                  'min-h-[44px] sm:min-h-[30px] rounded-full border px-3 text-[12px] font-medium transition-colors duration-150',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex flex-wrap items-center gap-4">
          <Switch
            checked={atsHighestOnly}
            onCheckedChange={onAtsHighestOnlyChange}
            label={copy.atsHighestOnly}
          />
          <Switch
            checked={favoritesOnly}
            onCheckedChange={onFavoritesOnlyChange}
            label={`${t('templates.filterFavorites')} (${favoritesCount})`}
          />
          <Switch
            checked={photoFriendlyOnly}
            onCheckedChange={onPhotoFriendlyOnlyChange}
            label={copy.photoFriendly}
          />
        </div>

        {hasAnyActiveFilter && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('common.reset')}
          </Button>
        )}
      </div>
    </div>
  );
}
