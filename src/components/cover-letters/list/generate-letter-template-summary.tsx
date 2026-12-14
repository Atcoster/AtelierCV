import type { CVDocument } from '@/types';
import { Badge } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CoverLetterTemplate } from '@/lib/templates/cover-letter-templates';
import { ScaledCoverLetterPreview } from '../preview/scaled-cover-letter-preview';

export interface GenerateLetterTemplateSummaryProps {
  selectedTemplate: CoverLetterTemplate;
  layoutLabel: string;
  toneLabel: string;
  effectiveAccent: string;
  companyAccent: string | null;
  companyName: string;
  roleTitle: string;
  selectedCv?: CVDocument;
}

/**
 * Compact scaled A4 summary card of the currently chosen template in GenerateLetterModal.
 */
export function GenerateLetterTemplateSummary({
  selectedTemplate,
  layoutLabel,
  toneLabel,
  effectiveAccent,
  companyAccent,
  companyName,
  roleTitle,
  selectedCv,
}: GenerateLetterTemplateSummaryProps) {
  const { t } = useI18n();

  return (
    <div className="flex items-start gap-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3">
      <div className="w-24 shrink-0 rounded-md bg-[var(--bg-desk)] p-1.5">
        <ScaledCoverLetterPreview
          template={selectedTemplate}
          accentOverride={effectiveAccent}
          className="shadow-sm"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
            {selectedTemplate.name}
          </span>
          <Badge tone="neutral">{layoutLabel}</Badge>
          <Badge tone="accent">{toneLabel}</Badge>
          {companyAccent && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-0.5 text-[11px] font-mono tabular-nums text-[var(--ink-secondary)]">
              <span
                className="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)] shrink-0"
                style={{ backgroundColor: companyAccent }}
                aria-hidden="true"
              />
              {companyAccent}
            </span>
          )}
        </div>
        <p className="text-[12px] leading-relaxed text-[var(--ink-secondary)]">
          {selectedTemplate.description}
        </p>
        <p className="text-[11.5px] text-[var(--ink-muted)]">
          {t('coverLetters.autoTargetLabel')}:{' '}
          <strong className="text-[var(--ink-primary)]">
            {companyName.trim() ||
              selectedCv?.targetCompany ||
              t('coverLetters.autoDetectFromJob')}
          </strong>{' '}
          ·{' '}
          <strong className="text-[var(--ink-primary)]">
            {roleTitle.trim() ||
              selectedCv?.targetRole ||
              t('coverLetters.autoDetectFromCvOrJob')}
          </strong>
        </p>
      </div>
    </div>
  );
}
