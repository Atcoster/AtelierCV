import { ArrowUpRight, Check, Columns2, Eye } from 'lucide-react';
import type { CVDesignConfig, TemplateMetadata } from '@/types';
import { Button, Tooltip } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { getTemplateGalleryCopy } from './template-i18n';

export interface TemplateCardActionsProps {
  template: TemplateMetadata;
  customDesign?: CVDesignConfig;
  isCompared: boolean;
  compareDisabled: boolean;
  onUseTemplate: (template: TemplateMetadata, customDesign?: CVDesignConfig) => void;
  onPreview: (template: TemplateMetadata) => void;
  onToggleCompare: (templateId: string) => void;
}

export function TemplateCardActions({
  template,
  customDesign,
  isCompared,
  compareDisabled,
  onUseTemplate,
  onPreview,
  onToggleCompare,
}: TemplateCardActionsProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  return (
    <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
      <Button
        variant="primary"
        size="sm"
        className="flex-1 min-w-0"
        onClick={() => onUseTemplate(template, customDesign)}
        rightIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        {t('templates.useTemplate')}
      </Button>
      <Tooltip content={t('templates.previewTemplate')}>
        <Button
          variant="outline"
          size="icon"
          aria-label={`${t('templates.previewTemplate')} ${template.name}`}
          onClick={() => onPreview(template)}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </Tooltip>
      <Tooltip
        content={
          compareDisabled && !isCompared
            ? copy.compareTooltipLimit
            : copy.compareTooltipAdd
        }
      >
        <Button
          variant={isCompared ? 'secondary' : 'ghost'}
          size="icon"
          disabled={compareDisabled && !isCompared}
          aria-label={
            isCompared ? `${copy.added}: ${template.name}` : `${copy.compare}: ${template.name}`
          }
          aria-pressed={isCompared}
          onClick={() => onToggleCompare(template.id)}
        >
          {isCompared ? (
            <Check className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
          ) : (
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </Button>
      </Tooltip>
    </div>
  );
}
