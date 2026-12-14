import { ArrowUpRight, Eye, Trash2 } from 'lucide-react';
import type { CustomCoverLetterTemplate } from '@/types';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  getLocalizedCoverLetterLayoutLabel,
  getLocalizedCoverLetterToneLabel,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { ScaledCoverLetterPreview } from '../preview/scaled-cover-letter-preview';

export interface TemplateGalleryCardProps {
  template: CoverLetterTemplate;
  rawCustom?: CustomCoverLetterTemplate;
  onUseTemplate: (templateId: string) => void;
  onPreviewTemplate: (template: CoverLetterTemplate) => void;
  onDeleteCustomTemplate: (template: CustomCoverLetterTemplate) => void;
}

/**
 * Tactile A4 template specimen card inside the Cover Letters Templates Gallery.
 */
export function TemplateGalleryCard({
  template,
  rawCustom,
  onUseTemplate,
  onPreviewTemplate,
  onDeleteCustomTemplate,
}: TemplateGalleryCardProps) {
  const { locale, t } = useI18n();
  const toneLabel = getLocalizedCoverLetterToneLabel(template.tone, locale);
  const layoutLabel = getLocalizedCoverLetterLayoutLabel(template.layoutStyle, locale);
  const primaryHeadingFont =
    template.fontPairing.split('+')[0]?.trim() || template.fontPairing;

  return (
    <Card
      surface="tile"
      padding="none"
      className="group flex min-w-0 flex-col overflow-hidden border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors duration-150"
    >
      <div className="min-w-0 bg-[var(--bg-desk)] p-2.5 border-b border-[var(--border-hairline)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {template.isCustom && (
              <Badge tone="accent">{t('coverLetters.customBadge')}</Badge>
            )}
            <Badge tone="neutral">{layoutLabel}</Badge>
          </div>
          <Badge tone="info" className="shrink-0">
            {toneLabel}
          </Badge>
        </div>

        <button
          type="button"
          onClick={() => onPreviewTemplate(template)}
          aria-label={t('coverLetters.previewTemplateAria', { name: template.name })}
          className="block w-full min-w-0 overflow-hidden rounded-md text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <ScaledCoverLetterPreview
            template={template}
            className="ring-1 ring-black/10 [[data-theme=dark]_&]:ring-white/10 shadow-[0_6px_18px_-4px_rgba(24,22,19,0.18)] transition-transform duration-200 group-hover:scale-[1.01]"
          />
        </button>

        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 min-w-0 text-[11.5px] font-medium text-[var(--ink-secondary)]">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/20"
              style={{ backgroundColor: template.accentColor }}
              aria-hidden="true"
            />
            <span className="truncate">{primaryHeadingFont}</span>
          </span>
          <span className="font-mono text-[11px] uppercase tabular-nums text-[var(--ink-muted)] shrink-0">
            {template.accentColor}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between p-3 gap-2.5">
        <div className="min-w-0 space-y-1">
          <h3 className="min-w-0 truncate font-display text-[17px] font-semibold leading-snug text-[var(--ink-primary)]">
            {template.name}
          </h3>
          <p className="line-clamp-2 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
            {template.description}
          </p>
          <p className="line-clamp-1 text-[11.5px] text-[var(--ink-muted)]">
            {template.bestFor}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            onClick={() => onUseTemplate(template.id)}
            rightIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('coverLetters.useTemplateButton')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPreviewTemplate(template)}
            leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('coverLetters.previewTemplateButton')}
          </Button>
          {rawCustom && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('coverLetters.deleteCustomTemplateAria', {
                name: rawCustom.name,
              })}
              onClick={() => onDeleteCustomTemplate(rawCustom)}
            >
              <Trash2
                className="h-3.5 w-3.5 text-[var(--semantic-danger)]"
                aria-hidden="true"
              />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
