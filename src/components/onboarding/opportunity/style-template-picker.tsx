import type * as React from 'react';
import { Check, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { Button, Card, ErrorBanner, Input } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { getTemplateById } from '@/lib/templates';
import type { CareerProfile, DesignRecommendation, TemplateMetadata } from '@/types';
import { STYLE_VARIATIONS, type CVStyleVariation } from '../types';
import { STYLE_LABEL_KEYS } from './opportunity-helpers';
import { TemplatePreviewCard } from './template-preview-card';

export interface StyleTemplatePickerProps {
  profile: CareerProfile;
  cvTitle: string;
  selectedStyle: CVStyleVariation;
  selectedTemplateId: string;
  recommendedTemplateId?: string;
  displayedTemplates: TemplateMetadata[];
  allTemplates: TemplateMetadata[];
  customTemplateIds: Set<string>;
  totalCount: number;
  searchQuery: string;
  showAll: boolean;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  companyPalette?: DesignRecommendation['recommendedPalette'];
  applyCompanyPalette: boolean;
  generating: boolean;
  generateError: string | null;
  onCvTitleChange: (title: string) => void;
  onStyleChange: (style: CVStyleVariation) => void;
  onSelectTemplate: (id: string) => void;
  onSearchQueryChange: (query: string) => void;
  onToggleShowAll: () => void;
  onGenerate: () => void;
}

export function StyleTemplatePicker({
  profile,
  cvTitle,
  selectedStyle,
  selectedTemplateId,
  recommendedTemplateId,
  displayedTemplates,
  allTemplates,
  customTemplateIds,
  totalCount,
  searchQuery,
  showAll,
  searchInputRef,
  companyPalette,
  applyCompanyPalette,
  generating,
  generateError,
  onCvTitleChange,
  onStyleChange,
  onSelectTemplate,
  onSearchQueryChange,
  onToggleShowAll,
  onGenerate,
}: StyleTemplatePickerProps) {
  const { t } = useI18n();
  const selectedName =
    allTemplates.find((tpl) => tpl.id === selectedTemplateId)?.name ??
    getTemplateById(selectedTemplateId).name;

  return (
    <Card surface="tile" padding="md" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('create.styleTitle')}
          </h3>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {t('create.styleSubtitle')}
          </p>
        </div>
        <div className="w-full sm:w-80">
          <Input
            label={t('create.cvTitleLabel')}
            value={cvTitle}
            onChange={(e) => onCvTitleChange(e.target.value)}
          />
        </div>
      </div>

      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2"
        role="radiogroup"
        aria-label={t('create.styleVariationAria')}
      >
        {STYLE_VARIATIONS.map((style) => {
          const active = selectedStyle === style.id;
          const styleKeys = STYLE_LABEL_KEYS[style.id];
          return (
            <button
              key={style.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onStyleChange(style.id)}
              className={cn(
                'rounded-xl border p-2.5 text-left min-h-[58px] transition-colors duration-150',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--ink-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] hover:bg-[var(--bg-tile)]',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold">
                  {styleKeys ? t(styleKeys.label) : style.label}
                </span>
                {active && (
                  <Check className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
                )}
              </div>
              <p className="mt-0.5 text-[12px] leading-snug text-[var(--ink-secondary)] line-clamp-2">
                {styleKeys ? t(styleKeys.desc) : style.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-md">
          <Input
            ref={searchInputRef}
            placeholder={t('create.searchTemplatesPlaceholder')}
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            leftAddon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
          />
        </div>
        {!searchQuery.trim() && totalCount > 8 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleShowAll}
            rightIcon={
              showAll ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {showAll
              ? t('create.showFewerTemplates')
              : t('create.showAllTemplates', { count: totalCount })}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {displayedTemplates.map((tpl) => (
          <TemplatePreviewCard
            key={tpl.id}
            template={tpl}
            profile={profile}
            isSelected={tpl.id === selectedTemplateId}
            isRecommended={recommendedTemplateId === tpl.id}
            isCustom={customTemplateIds.has(tpl.id)}
            companyPalette={companyPalette}
            applyCompanyPalette={applyCompanyPalette}
            onSelect={onSelectTemplate}
          />
        ))}
      </div>

      {generateError && (
        <ErrorBanner
          title={t('create.generateErrorTitle')}
          message={generateError}
          onRetry={onGenerate}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-hairline)]">
        <p className="text-[12.5px] text-[var(--ink-muted)]">
          {t('create.selectedTemplateLabel')}:{' '}
          <strong className="text-[var(--ink-primary)]">{selectedName}</strong>
        </p>
        <Button
          variant="primary"
          size="lg"
          loading={generating}
          onClick={onGenerate}
        >
          {generating ? t('create.generating') : t('create.generateButton')}
        </Button>
      </div>
    </Card>
  );
}
