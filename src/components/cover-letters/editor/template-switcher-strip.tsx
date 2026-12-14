import { Check, LayoutTemplate, Link2, Plus, RotateCcw, Sparkles } from 'lucide-react';
import type { AIApplyMode, CoverLetter } from '@/types';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  COVER_LETTER_ACCENT_SWATCHES,
  getLocalizedCoverLetterLayoutLabel,
  sanitizeHexColor,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';

export interface TemplateSwitcherStripProps {
  letter: CoverLetter;
  allTemplates: CoverLetterTemplate[];
  activeTemplate: CoverLetterTemplate;
  activeLayoutLabel: string;
  hasLinkedCv?: boolean;
  isMirroringLinkedCv?: boolean;
  onMirrorLinkedCv?: () => void;
  aiApplyMode: AIApplyMode;
  polishing: boolean;
  onSelectTemplate: (tpl: CoverLetterTemplate) => void;
  onOpenTemplateModal: () => void;
  onAiPolish: () => void;
  onUpdateAccent: (hex: string) => void;
}

/**
 * 1-click template radiogroup, AI Polish action bar, and executive accent color strip.
 */
export function TemplateSwitcherStrip({
  letter,
  allTemplates,
  activeTemplate,
  activeLayoutLabel,
  hasLinkedCv = false,
  isMirroringLinkedCv = false,
  onMirrorLinkedCv,
  aiApplyMode,
  polishing,
  onSelectTemplate,
  onOpenTemplateModal,
  onAiPolish,
  onUpdateAccent,
}: TemplateSwitcherStripProps) {
  const { locale, t } = useI18n();
  const currentAccent = sanitizeHexColor(
    letter.content.accentColor || activeTemplate.accentColor,
    activeTemplate.accentColor,
  );
  const hasCustomAccent =
    Boolean(letter.content.accentColor) &&
    letter.content.accentColor!.toUpperCase() !== activeTemplate.accentColor.toUpperCase();

  return (
    <Card surface="tray" padding="sm" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
          <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
            {t('coverLetters.templateSwitcherTitle')}
          </span>
          <Badge tone="neutral">{activeLayoutLabel}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasLinkedCv && onMirrorLinkedCv && (
            <Button
              variant={isMirroringLinkedCv ? 'secondary' : 'outline'}
              size="sm"
              onClick={onMirrorLinkedCv}
              leftIcon={<Link2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t('coverLetters.mirrorCvThemeButton')}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenTemplateModal}
            leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('coverLetters.aiTemplateButton')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={polishing}
            onClick={onAiPolish}
            leftIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {polishing ? t('coverLetters.aiPolishing') : t('coverLetters.aiPolishButton')}
          </Button>
          <Badge tone={aiApplyMode === 'autopilot' ? 'success' : 'info'}>
            {aiApplyMode === 'autopilot'
              ? t('coverLetters.modeAutopilot')
              : t('coverLetters.modeReview')}
          </Badge>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label={t('coverLetters.templateSwitcherAria')}
        className="flex items-center gap-2 overflow-x-auto pb-1.5"
      >
        {allTemplates.map((tpl) => {
          const isSelected = tpl.id === activeTemplate.id;
          const tplLayoutLabel = getLocalizedCoverLetterLayoutLabel(tpl.layoutStyle, locale);
          return (
            <button
              key={tpl.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectTemplate(tpl)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--ink-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <span
                className="h-3 w-3 rounded-full border border-black/15 shrink-0"
                style={{ backgroundColor: tpl.accentColor }}
                aria-hidden="true"
              />
              <span className="flex flex-col leading-tight">
                <span className="text-[12.5px] font-medium whitespace-nowrap">
                  {tpl.name}
                </span>
                <span className="text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                  {tplLayoutLabel}
                </span>
              </span>
              {tpl.isCustom && (
                <span className="text-[11px] uppercase tracking-wide text-[var(--accent-fg)]">
                  {t('coverLetters.aiBadgeShort')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11.5px] font-medium text-[var(--ink-muted)] mr-1">
            {t('coverLetters.accentColorOverrideLabel')}
          </span>
          {COVER_LETTER_ACCENT_SWATCHES.map((swatch) => {
            const active = currentAccent.toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={swatch.id}
                type="button"
                data-touch-compact=""
                title={`${swatch.label} (${swatch.hex})`}
                aria-label={swatch.label}
                aria-pressed={active}
                onClick={() => onUpdateAccent(swatch.hex)}
                className={`relative inline-flex h-8 w-8 sm:h-6 sm:w-6 items-center justify-center rounded-full border transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  active
                    ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-tray)] border-black/30 scale-105'
                    : 'border-black/20 hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                {active && <Check className="h-3 w-3 text-white" aria-hidden="true" />}
              </button>
            );
          })}
          <input
            type="color"
            aria-label={t('coverLetters.previewCustomAccentAria')}
            value={currentAccent}
            onChange={(e) =>
              onUpdateAccent(sanitizeHexColor(e.target.value, activeTemplate.accentColor))
            }
            className="ml-1 h-8 w-8 sm:h-6 sm:w-6 cursor-pointer rounded border border-[var(--border-strong)] bg-transparent p-0"
          />
        </div>

        {hasCustomAccent && (
          <button
            type="button"
            aria-label={t('coverLetters.resetTemplateAccentAria')}
            onClick={() => onUpdateAccent(activeTemplate.accentColor)}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--accent-fg)] hover:underline"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            {t('coverLetters.previewResetAccent')}
          </button>
        )}
      </div>
    </Card>
  );
}
