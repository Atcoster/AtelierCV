import * as React from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import {
  COVER_LETTER_ACCENT_SWATCHES,
  sanitizeHexColor,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';

export interface PreviewModalRailProps {
  template: CoverLetterTemplate;
  layoutLabel: string;
  toneLabel: string;
  selectedAccent: string;
  defaultAccent: string;
  onSelectAccent: (hex: string) => void;
}

/**
 * Right-hand inspection & live accent customization rail for CoverLetterPreviewModal.
 */
export function PreviewModalRail({
  template,
  layoutLabel,
  toneLabel,
  selectedAccent,
  defaultAccent,
  onSelectAccent,
}: PreviewModalRailProps) {
  const { t } = useI18n();
  const customColorId = React.useId();
  const isCustomAccent = selectedAccent.toUpperCase() !== defaultAccent.toUpperCase();

  return (
    <div className="min-w-0 space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 text-[13px]">
      <div className="flex flex-wrap items-center gap-1.5">
        {template.isCustom && (
          <Badge tone="accent">{t('coverLetters.customBadge')}</Badge>
        )}
        <Badge tone="neutral">{layoutLabel}</Badge>
        <Badge tone="info">{toneLabel}</Badge>
      </div>

      <dl className="space-y-1.5 text-[12.5px] border-t border-[var(--border-hairline)] pt-3">
        <div className="flex justify-between gap-2">
          <dt className="text-[var(--ink-muted)] shrink-0">
            {t('coverLetters.previewLayoutSpecLabel')}
          </dt>
          <dd className="font-medium text-[var(--ink-primary)] text-right truncate">
            {layoutLabel}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[var(--ink-muted)] shrink-0">
            {t('coverLetters.previewToneSpecLabel')}
          </dt>
          <dd className="font-medium text-[var(--ink-primary)] text-right truncate">
            {toneLabel}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[var(--ink-muted)] shrink-0">
            {t('coverLetters.previewFontsSpecLabel')}
          </dt>
          <dd className="font-medium text-[var(--ink-primary)] text-right truncate">
            {template.fontPairing}
          </dd>
        </div>
      </dl>

      <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
            <Palette className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
            {t('coverLetters.previewAccentHeading')}
          </span>
          {isCustomAccent && (
            <button
              type="button"
              onClick={() => onSelectAccent(defaultAccent)}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--accent-fg)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('coverLetters.previewResetAccent')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 justify-items-center">
          {COVER_LETTER_ACCENT_SWATCHES.map((swatch) => {
            const active = selectedAccent.toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={swatch.id}
                type="button"
                title={`${swatch.label} (${swatch.hex})`}
                aria-label={swatch.label}
                aria-pressed={active}
                onClick={() => onSelectAccent(swatch.hex)}
                className={cn(
                  'relative inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center rounded-full border transition-transform duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                  active
                    ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-tray)] border-black/30 scale-105'
                    : 'border-black/20 hover:scale-105',
                )}
                style={{ backgroundColor: swatch.hex }}
              >
                {active && (
                  <Check className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2.5 py-1.5">
          <div className="min-w-0">
            <label
              htmlFor={customColorId}
              className="block text-[11.5px] font-medium text-[var(--ink-secondary)] leading-tight"
            >
              {t('coverLetters.previewCustomAccentLabel')}
            </label>
            <span className="block font-mono text-[11px] uppercase text-[var(--ink-muted)] tabular-nums">
              {selectedAccent}
            </span>
          </div>
          <input
            id={customColorId}
            type="color"
            aria-label={t('coverLetters.previewCustomAccentAria')}
            value={selectedAccent}
            onChange={(e) =>
              onSelectAccent(sanitizeHexColor(e.target.value, defaultAccent))
            }
            className="h-10 w-10 sm:h-7 sm:w-7 shrink-0 cursor-pointer rounded border border-[var(--border-strong)] bg-transparent p-0"
          />
        </div>
      </div>

      <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-3">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
          {t('coverLetters.previewBestForHeading')}
        </p>
        <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
          {template.bestFor}
        </p>
      </div>

      <p className="border-t border-[var(--border-hairline)] pt-3 text-[11.5px] leading-relaxed text-[var(--ink-muted)]">
        {t('coverLetters.previewSampleNotice')}
      </p>
    </div>
  );
}
