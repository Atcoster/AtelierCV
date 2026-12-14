import { Palette } from 'lucide-react';
import { Badge } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CoverLetterTemplate } from '@/lib/templates/cover-letter-templates';
import { ScaledCoverLetterPreview } from '../preview/scaled-cover-letter-preview';
import type { PreviewDraft } from './types';

export interface TemplateStudioPreviewPaneProps {
  hasAiPreview: boolean;
  liveDraft: PreviewDraft;
  livePreviewSpec: Pick<
    CoverLetterTemplate,
    'id' | 'name' | 'tone' | 'layoutStyle' | 'accentColor' | 'fontPairing'
  >;
  localizedLayoutLabel: string;
  localizedToneLabel: string;
}

/**
 * Right-hand live scaled A4 preview column for CoverLetterTemplateModal.
 */
export function TemplateStudioPreviewPane({
  hasAiPreview,
  liveDraft,
  livePreviewSpec,
  localizedLayoutLabel,
  localizedToneLabel,
}: TemplateStudioPreviewPaneProps) {
  const { t } = useI18n();

  return (
    <div className="lg:col-span-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 flex flex-col justify-between gap-3">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-secondary)]">
            <Palette className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
            {hasAiPreview
              ? t('coverLetters.aiPreviewHeading')
              : t('coverLetters.livePreviewHeading')}
          </span>
          <Badge tone={hasAiPreview ? 'success' : 'neutral'}>{localizedLayoutLabel}</Badge>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-desk)] p-3">
          <ScaledCoverLetterPreview
            template={livePreviewSpec}
            className="shadow-[0_6px_18px_-4px_rgba(24,22,19,0.18)]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-[15px] font-semibold text-[var(--ink-primary)] truncate">
              {liveDraft.name}
            </p>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-[var(--ink-muted)] shrink-0"
              title={t('coverLetters.accentColorTitle')}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: liveDraft.accentColor }}
              />
              {liveDraft.accentColor}
            </span>
          </div>
          <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
            {liveDraft.description}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">
            {t('coverLetters.fontsLabel')}{' '}
            <strong className="text-[var(--ink-secondary)]">{liveDraft.fontPairing}</strong>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
        <span>{t('coverLetters.toneFooterLabel', { tone: localizedToneLabel })}</span>
        <span>{t('coverLetters.savedLocallyFooter')}</span>
      </div>
    </div>
  );
}
