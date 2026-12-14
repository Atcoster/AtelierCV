import { Building2, ShieldCheck, Sparkles } from 'lucide-react';
import type { JobAnalysis } from '@/types';
import { Badge } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AnalysisMatchStats } from './dossier-helpers';

export interface DossierAnalysisCardProps {
  selectedAnalysis: JobAnalysis;
  analysisMatch: AnalysisMatchStats | null;
}

export function DossierAnalysisCard({
  selectedAnalysis,
  analysisMatch,
}: DossierAnalysisCardProps) {
  const { t } = useI18n();

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Building2
            className="h-4 w-4 shrink-0 text-[var(--accent-fg)]"
            aria-hidden="true"
          />
          <span className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
            {selectedAnalysis.companyName} — {selectedAnalysis.jobTitle}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {analysisMatch && (
            <Badge tone="success" className="tabular-nums text-[11px]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {t('applications.matchScoreBadge', { score: analysisMatch.pct })}
            </Badge>
          )}
          {selectedAnalysis.analysis?.authenticity && (
            <Badge tone="info" className="tabular-nums text-[11px]">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {t('applications.authenticityScoreBadge', {
                score: selectedAnalysis.analysis.authenticity.score,
              })}
            </Badge>
          )}
        </div>
      </div>

      {analysisMatch && (
        <p className="text-[12.5px] text-[var(--ink-secondary)] tabular-nums">
          {t('applications.analysisMatchSummary', {
            matched: analysisMatch.matched,
            total: analysisMatch.total,
            pct: analysisMatch.pct,
          })}
        </p>
      )}
      {selectedAnalysis.companyIntel?.summary && (
        <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
          {selectedAnalysis.companyIntel.summary}
        </p>
      )}
      {selectedAnalysis.companyIntel?.toneRecommendation && (
        <p className="text-[12px] text-[var(--ink-muted)]">
          {t('applications.recommendedTone', {
            tone: selectedAnalysis.companyIntel.toneRecommendation,
          })}
        </p>
      )}
    </div>
  );
}
