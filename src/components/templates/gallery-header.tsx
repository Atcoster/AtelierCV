import { FileText, Plus } from 'lucide-react';
import { TEMPLATES } from '@/lib/templates';
import { useI18n } from '@/lib/i18n';
import { Badge, Button, Switch } from '@/components/ui';
import { getTemplateGalleryCopy } from './template-i18n';

export interface TemplatesGalleryHeaderProps {
  hasRealContent: boolean;
  useRealProfilePreview: boolean;
  onUseRealProfilePreviewChange: (val: boolean) => void;
  onOpenAiStudio: () => void;
  embedded?: boolean;
}

export function TemplatesGalleryHeader({
  hasRealContent,
  useRealProfilePreview,
  onUseRealProfilePreviewChange,
  onOpenAiStudio,
  embedded = false,
}: TemplatesGalleryHeaderProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);
  const HeadingTag = embedded ? 'h2' : 'h1';

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
      <div className="space-y-0.5">
        <div className="flex items-center gap-2">
          <HeadingTag className="font-display text-[20px] sm:text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {t('templates.title')}
          </HeadingTag>
          <Badge tone="accent" className="tabular-nums">
            {TEMPLATES.length} {copy.templatesBadge}
          </Badge>
        </div>
        <p className="text-[13px] text-[var(--ink-secondary)] max-w-2xl">
          {t('templates.subtitle')}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        {hasRealContent ? (
          <Switch
            checked={useRealProfilePreview}
            onCheckedChange={onUseRealProfilePreviewChange}
            label={copy.previewWithProfile}
          />
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-1 text-[12px] text-[var(--ink-secondary)]">
            <FileText className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
            {t('templates.samplePersonaNotice')}
          </span>
        )}
        <Button
          variant="primary"
          size="sm"
          onClick={onOpenAiStudio}
          leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('templates.generateAiTemplate')}
        </Button>
      </div>
    </div>
  );
}
