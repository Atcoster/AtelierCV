import { Layers, Plus } from 'lucide-react';
import type { CareerProfile, CustomCVTemplate, TemplateMetadata } from '@/types';
import { useI18n } from '@/lib/i18n';
import { Badge, Button, EmptyState } from '@/components/ui';
import { CustomTemplateCard } from './custom-template-card';
import { getTemplateGalleryCopy } from './template-i18n';

export function CustomTemplatesSection({
  visible,
  totalCustomCount,
  filteredCustomTemplates,
  previewProfile,
  onOpenAiStudio,
  onResetFilters,
  onDelete,
  onUse,
  onPreview,
}: {
  visible: boolean;
  totalCustomCount: number;
  filteredCustomTemplates: CustomCVTemplate[];
  previewProfile: CareerProfile;
  onOpenAiStudio: () => void;
  onResetFilters: () => void;
  onDelete: (tpl: CustomCVTemplate) => void;
  onUse: (customTpl: CustomCVTemplate, asMetadata: TemplateMetadata) => void;
  onPreview: (asMetadata: TemplateMetadata) => void;
}) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  if (!visible) return null;

  return (
    <section aria-label={t('templates.myAiTemplatesTitle')} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h3 className="font-display text-[20px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {t('templates.myAiTemplatesTitle')}
          </h3>
          <Badge tone="accent" className="tabular-nums">
            {t('templates.savedLocallyCount', { count: filteredCustomTemplates.length })}
          </Badge>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenAiStudio}
          leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('templates.createNewAiTemplate')}
        </Button>
      </div>

      {filteredCustomTemplates.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" aria-hidden="true" />}
          title={
            totalCustomCount === 0
              ? t('templates.noCustomYetTitle')
              : t('templates.noCustomMatchTitle')
          }
          description={
            totalCustomCount === 0
              ? t('templates.noCustomYetDesc')
              : t('templates.noCustomMatchDesc')
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="primary"
                onClick={onOpenAiStudio}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                {t('templates.generateAiTemplate')}
              </Button>
              {totalCustomCount > 0 && (
                <Button variant="outline" onClick={onResetFilters}>
                  {copy.resetAllFilters}
                </Button>
              )}
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filteredCustomTemplates.map((customTpl) => (
            <CustomTemplateCard
              key={customTpl.id}
              customTpl={customTpl}
              previewProfile={previewProfile}
              onDelete={onDelete}
              onUse={onUse}
              onPreview={onPreview}
            />
          ))}
        </div>
      )}
    </section>
  );
}
