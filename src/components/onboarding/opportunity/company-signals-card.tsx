import { Compass, Palette } from 'lucide-react';
import { Badge, Card, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { getTemplateById } from '@/lib/templates';
import type { CompanyIntelligence, DesignRecommendation } from '@/types';

export interface CompanySignalsCardProps {
  companyIntel: CompanyIntelligence | null;
  designRecommendation: DesignRecommendation | null;
  useCompanyDesign: boolean;
  onUseCompanyDesignChange: (next: boolean) => void;
}

export function CompanySignalsCard({
  companyIntel,
  designRecommendation,
  useCompanyDesign,
  onUseCompanyDesignChange,
}: CompanySignalsCardProps) {
  const { t } = useI18n();
  const companyPalette = designRecommendation?.recommendedPalette;

  const localizeConfidence = (level: string) => {
    const normalized = level.toLowerCase();
    if (normalized === 'high') return t('create.confidenceHigh');
    if (normalized === 'medium') return t('create.confidenceMedium');
    if (normalized === 'low') return t('create.confidenceLow');
    return level;
  };

  return (
    <Card surface="tile" padding="md" className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
          <h3 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('create.companySignalsTitle')}
          </h3>
        </div>
        {companyIntel && (
          <Badge tone="neutral">
            {t('create.confidenceLabel', {
              level: localizeConfidence(companyIntel.researchConfidence),
            })}
          </Badge>
        )}
      </div>

      {companyIntel ? (
        <div className="space-y-3 text-[13px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="min-w-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5">
              <span className="block text-[11px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                {t('create.industryLabel')}
              </span>
              <span className="font-medium text-[var(--ink-primary)]">
                {companyIntel.industry || t('create.industryNotDetected')}
              </span>
            </div>
            <div className="min-w-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5">
              <span className="block text-[11px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                {t('create.toneLabel')}
              </span>
              <span className="font-medium text-[var(--ink-primary)]">
                {companyIntel.toneRecommendation || t('create.toneFallback')}
              </span>
            </div>
          </div>

          {companyIntel.cultureSignals.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {companyIntel.cultureSignals.map((sig) => (
                <Badge key={sig} tone="info">
                  {sig}
                </Badge>
              ))}
            </div>
          )}

          {companyIntel.summary && (
            <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
              {companyIntel.summary}
            </p>
          )}
        </div>
      ) : (
        <p className="text-[13px] text-[var(--ink-muted)]">{t('create.noCompanyUrlNotice')}</p>
      )}

      {designRecommendation && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {t('create.recommendedTemplateLabel')}:{' '}
              {getTemplateById(designRecommendation.recommendedTemplateId).name}
            </span>
            <Badge tone="accent">
              {t('create.atsStrictnessBadge', {
                level: designRecommendation.atsStrictness,
              })}
            </Badge>
          </div>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {designRecommendation.rationale}
          </p>
          {companyPalette && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
                <span className="text-[12px] text-[var(--ink-secondary)]">
                  {t('create.extractedPaletteLabel')}
                </span>
                {[companyPalette.primary, companyPalette.accent, companyPalette.headings].map(
                  (hex, i) => (
                    <span
                      key={`${hex}-${i}`}
                      title={hex}
                      className="inline-block h-4 w-4 rounded-full border border-[var(--border-strong)]"
                      style={{ backgroundColor: hex }}
                    />
                  ),
                )}
              </div>
              <Switch
                checked={useCompanyDesign}
                onCheckedChange={onUseCompanyDesignChange}
                label={t('create.applyAccentLabel')}
              />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
