import { LayoutTemplate, Search } from 'lucide-react';
import type { CustomCoverLetterTemplate } from '@/types';
import { Badge, Button, EmptyState, Input } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import {
  COVER_LETTER_LAYOUT_STYLES,
  getLocalizedCoverLetterLayoutLabel,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { TemplateGalleryCard } from './template-gallery-card';
import type { LayoutFilterValue } from './types';

export interface TemplatesGallerySectionProps {
  allTemplatesCount: number;
  filteredTemplates: CoverLetterTemplate[];
  customTemplates: CustomCoverLetterTemplate[];
  templateSearch: string;
  onTemplateSearchChange: (value: string) => void;
  layoutFilter: LayoutFilterValue;
  onLayoutFilterChange: (value: LayoutFilterValue) => void;
  onUseTemplate: (templateId: string) => void;
  onPreviewTemplate: (template: CoverLetterTemplate) => void;
  onDeleteCustomTemplate: (template: CustomCoverLetterTemplate) => void;
}

/**
 * Filterable cover letter template gallery displaying scaled A4 specimens.
 */
export function TemplatesGallerySection({
  allTemplatesCount,
  filteredTemplates,
  customTemplates,
  templateSearch,
  onTemplateSearchChange,
  layoutFilter,
  onLayoutFilterChange,
  onUseTemplate,
  onPreviewTemplate,
  onDeleteCustomTemplate,
}: TemplatesGallerySectionProps) {
  const { locale, t } = useI18n();

  const pillClass = (active: boolean) =>
    cn(
      'inline-flex items-center rounded-lg border min-h-[44px] sm:min-h-[30px] px-2.5 text-[12px] font-medium transition-colors duration-150',
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
      active
        ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
        : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
    );

  return (
    <section aria-labelledby="cover-letter-templates-heading" className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <LayoutTemplate className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
            <h2
              id="cover-letter-templates-heading"
              className="font-display text-[18px] font-semibold text-[var(--ink-primary)]"
            >
              {t('coverLetters.templatesHeading')}
            </h2>
            <Badge tone="neutral" className="tabular-nums">
              {t('coverLetters.templatesShowingCount', {
                shown: filteredTemplates.length,
                total: allTemplatesCount,
              })}
            </Badge>
          </div>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {t('coverLetters.templatesHelper')}
          </p>
        </div>

        <div className="w-full lg:w-72">
          <Input
            aria-label={t('coverLetters.templateSearchPlaceholder')}
            placeholder={t('coverLetters.templateSearchPlaceholder')}
            value={templateSearch}
            onChange={(e) => onTemplateSearchChange(e.target.value)}
            leftAddon={<Search className="h-4 w-4" aria-hidden="true" />}
          />
        </div>
      </div>

      <div
        role="group"
        aria-label={t('coverLetters.filterTemplatesAria')}
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          aria-pressed={layoutFilter === 'all'}
          onClick={() => onLayoutFilterChange('all')}
          className={pillClass(layoutFilter === 'all')}
        >
          {t('coverLetters.filterAllLayouts')}
        </button>

        {COVER_LETTER_LAYOUT_STYLES.map((style) => (
          <button
            key={style}
            type="button"
            aria-pressed={layoutFilter === style}
            onClick={() => onLayoutFilterChange(style)}
            className={pillClass(layoutFilter === style)}
          >
            {getLocalizedCoverLetterLayoutLabel(style, locale)}
          </button>
        ))}

        {customTemplates.length > 0 && (
          <button
            type="button"
            aria-pressed={layoutFilter === 'custom'}
            onClick={() => onLayoutFilterChange('custom')}
            className={cn(pillClass(layoutFilter === 'custom'), 'tabular-nums')}
          >
            {t('coverLetters.filterCustomOnly')} ({customTemplates.length})
          </button>
        )}
      </div>

      {filteredTemplates.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate className="h-5 w-5" aria-hidden="true" />}
          title={t('coverLetters.noMatchingTemplatesTitle')}
          description={t('coverLetters.noMatchingTemplatesDesc')}
          action={
            <Button
              variant="outline"
              onClick={() => {
                onTemplateSearchChange('');
                onLayoutFilterChange('all');
              }}
            >
              {t('coverLetters.resetTemplateFilters')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTemplates.map((tpl) => (
            <TemplateGalleryCard
              key={tpl.id}
              template={tpl}
              rawCustom={
                tpl.isCustom ? customTemplates.find((c) => c.id === tpl.id) : undefined
              }
              onUseTemplate={onUseTemplate}
              onPreviewTemplate={onPreviewTemplate}
              onDeleteCustomTemplate={onDeleteCustomTemplate}
            />
          ))}
        </div>
      )}
    </section>
  );
}
