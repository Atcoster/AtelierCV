import { Building2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVDesignConfig, JobAnalysis } from '@/types';

export interface CompanyPaletteCardProps {
  jobAnalysis: JobAnalysis | null;
  onUpdateColors: (patch: Partial<CVDesignConfig['colors']>) => void;
}

/**
 * Extracted company-inspired palette card sourced from the linked job analysis.
 */
export function CompanyPaletteCard({
  jobAnalysis,
  onUpdateColors,
}: CompanyPaletteCardProps) {
  const { t } = useI18n();
  const companyPalette = jobAnalysis?.designRecommendation?.recommendedPalette;

  return (
    <Card surface="tray" padding="sm" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Building2 className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
          <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
            {t('editor.companyPaletteTitle')}
          </span>
        </div>
        {companyPalette && (
          <Badge tone="accent">{t('editor.extractedBadge')}</Badge>
        )}
      </div>

      {companyPalette ? (
        <>
          <div className="flex items-center gap-2">
            {[
              { hex: companyPalette.primary, role: t('editor.swatchPrimary') },
              { hex: companyPalette.accent, role: t('editor.swatchAccent') },
              { hex: companyPalette.headings, role: t('editor.swatchHeadings') },
            ].map((swatch, i) => (
              <span
                key={`${swatch.hex}-${i}`}
                role="img"
                aria-label={t('editor.companySwatchAria', {
                  role: swatch.role,
                  hex: swatch.hex,
                })}
                className="h-5 w-5 rounded-full border border-[var(--border-strong)]"
                style={{ backgroundColor: swatch.hex }}
                title={`${swatch.role}: ${swatch.hex}`}
              />
            ))}
            <span className="text-[12px] text-[var(--ink-secondary)] truncate">
              {jobAnalysis?.companyName}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() =>
              onUpdateColors({
                primary: companyPalette.primary,
                accent: companyPalette.accent,
                headings: companyPalette.headings,
              })
            }
          >
            {t('editor.applyCompanyPalette')}
          </Button>
        </>
      ) : (
        <p className="text-[12px] text-[var(--ink-muted)]">
          {t('editor.companyPaletteEmpty')}
        </p>
      )}
    </Card>
  );
}
