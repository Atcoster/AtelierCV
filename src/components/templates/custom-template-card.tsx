import { ArrowUpRight, Eye, HardDrive, Sparkles, Trash2 } from 'lucide-react';
import type { CareerProfile, CustomCVTemplate, TemplateMetadata } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Badge, Button, Card, Tooltip } from '@/components/ui';
import { ScaledCVPreview } from './scaled-cv-preview';
import { CATEGORY_MESSAGE_KEY, getLocalizedBlueprint } from './template-i18n';
import { customTemplateToMetadata } from './template-shared';

export function CustomTemplateCard({
  customTpl,
  previewProfile,
  onDelete,
  onUse,
  onPreview,
}: {
  customTpl: CustomCVTemplate;
  previewProfile: CareerProfile;
  onDelete: (tpl: CustomCVTemplate) => void;
  onUse: (customTpl: CustomCVTemplate, asMetadata: TemplateMetadata) => void;
  onPreview: (asMetadata: TemplateMetadata) => void;
}) {
  const { locale, t } = useI18n();
  const asMetadata = customTemplateToMetadata(customTpl, t);

  return (
    <Card
      surface="tile"
      padding="none"
      className="group flex flex-col overflow-hidden border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors duration-150"
    >
      <div className="bg-[var(--bg-tray)] p-2.5 border-b border-[var(--border-hairline)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="accent" className="gap-1">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {t('templates.aiCustomBadge')}
            </Badge>
            <Badge tone="neutral" className="gap-1">
              <HardDrive className="h-3 w-3" aria-hidden="true" />
              {t('templates.savedLocallyBadge')}
            </Badge>
          </div>
          <button
            type="button"
            aria-label={t('templates.deleteCustomAria', { name: customTpl.name })}
            onClick={() => onDelete(customTpl)}
            className={cn(
              'inline-flex min-h-[44px] min-w-[44px] sm:min-h-[30px] sm:min-w-[30px] sm:h-[30px] sm:w-[30px] items-center justify-center rounded-full border shrink-0',
              'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-muted)]',
              'hover:border-[var(--semantic-danger)]/40 hover:text-[var(--semantic-danger)]',
              'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)]',
            )}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <ScaledCVPreview
          profile={previewProfile}
          design={{ ...customTpl.designConfig, documentLocale: locale }}
          className="border-[var(--border-hairline)] shadow-[0_2px_8px_rgba(24,22,19,0.08)]"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium text-[var(--ink-muted)] truncate">
            {getLocalizedBlueprint(customTpl.designConfig.layout.blueprint, locale)} ·{' '}
            {customTpl.designConfig.typography.headingFont}
          </span>
          <span
            className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
            style={{ backgroundColor: customTpl.designConfig.colors.accent }}
            title={t('templates.accentTitle', { color: customTpl.designConfig.colors.accent })}
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex items-start justify-between gap-2 min-w-0">
            <h4 className="min-w-0 truncate font-display text-[17px] font-semibold leading-snug text-[var(--ink-primary)]">
              {customTpl.name}
            </h4>
            <Badge tone="neutral" className="shrink-0">
              {t(CATEGORY_MESSAGE_KEY[customTpl.category])}
            </Badge>
          </div>
          <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)] line-clamp-2">
            {customTpl.description ||
              customTpl.samplePrompt ||
              t('templates.customShortFallback')}
          </p>
        </div>

        <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
          <Button
            variant="primary"
            size="sm"
            className="flex-1 min-w-0"
            onClick={() => onUse(customTpl, asMetadata)}
            rightIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('templates.useTemplate')}
          </Button>
          <Tooltip content={t('templates.previewTemplate')}>
            <Button
              variant="outline"
              size="icon"
              aria-label={`${t('templates.previewTemplate')} ${customTpl.name}`}
              onClick={() => onPreview(asMetadata)}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Tooltip>
        </div>
      </div>
    </Card>
  );
}
