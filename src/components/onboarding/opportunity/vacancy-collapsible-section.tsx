import { ChevronDown, ChevronUp, Target, X } from 'lucide-react';
import {
  VacancyInputAssistant,
  type VacancyAnalysisResult,
} from '@/components/shared/vacancy-input-assistant';
import { Badge, Button, Card, Skeleton } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { AuthenticityCard } from './authenticity-card';
import { CompanySignalsCard } from './company-signals-card';
import { RankedRequirementsCard } from './ranked-requirements-card';

interface VacancyCollapsibleSectionProps {
  open: boolean;
  onToggleOpen: () => void;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  analyzing: boolean;
  analysisResult: VacancyAnalysisResult | null;
  useCompanyDesign: boolean;
  onJobTitleChange: (val: string) => void;
  onCompanyNameChange: (val: string) => void;
  onJobDescriptionChange: (val: string) => void;
  onAnalysisComplete: (result: VacancyAnalysisResult) => void;
  onClearAnalysis: () => void;
  onAnalyzingChange: (val: boolean) => void;
  onUseCompanyDesignChange: (val: boolean) => void;
}

export function VacancyCollapsibleSection({
  open,
  onToggleOpen,
  jobTitle,
  companyName,
  jobDescription,
  analyzing,
  analysisResult,
  useCompanyDesign,
  onJobTitleChange,
  onCompanyNameChange,
  onJobDescriptionChange,
  onAnalysisComplete,
  onClearAnalysis,
  onAnalyzingChange,
  onUseCompanyDesignChange,
}: VacancyCollapsibleSectionProps) {
  const { t } = useI18n();
  const payload = analysisResult?.jobAnalysis.analysis ?? null;

  return (
    <Card surface="tile" padding="sm" className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggleOpen}
          className="flex flex-1 items-center justify-between gap-3 rounded-lg px-1.5 py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Target className="h-4 w-4 shrink-0 text-[var(--accent-fg)] mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {t('create.optionalJobToggle')}
              </p>
              <p className="text-[12px] text-[var(--ink-secondary)]">
                {t('create.optionalJobHint')}
              </p>
            </div>
          </div>
          {open ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
          )}
        </button>

        {!open && analysisResult && (
          <div className="flex items-center gap-1.5 shrink-0 pl-7 sm:pl-0">
            <Badge tone="accent">
              {t('create.activeOfferChip', {
                company: analysisResult.jobAnalysis.companyName || companyName || '-',
                role: analysisResult.jobAnalysis.jobTitle || jobTitle || '-',
              })}
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearAnalysis}
              aria-label={t('create.clearOfferBtn')}
              leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t('create.clearOfferBtn')}
            </Button>
          </div>
        )}
      </div>

      {open && (
        <div className="space-y-4 pt-1 border-t border-[var(--border-hairline)]">
          <VacancyInputAssistant
            jobTitle={jobTitle}
            companyName={companyName}
            jobDescription={jobDescription}
            onJobTitleChange={onJobTitleChange}
            onCompanyNameChange={onCompanyNameChange}
            onJobDescriptionChange={onJobDescriptionChange}
            analysisResult={analysisResult}
            onAnalysisComplete={onAnalysisComplete}
            onClearAnalysis={onClearAnalysis}
            onAnalyzingChange={onAnalyzingChange}
            useCompanyDesign={useCompanyDesign}
            onUseCompanyDesignChange={onUseCompanyDesignChange}
          />
          {analyzing && (
            <Card surface="tray" padding="md" className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-36 w-full" />
            </Card>
          )}
          {!analyzing && analysisResult && payload && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <RankedRequirementsCard jobAnalysis={analysisResult.jobAnalysis} />
              <CompanySignalsCard
                companyIntel={analysisResult.jobAnalysis.companyIntel ?? null}
                designRecommendation={analysisResult.designRecommendation}
                useCompanyDesign={useCompanyDesign}
                onUseCompanyDesignChange={onUseCompanyDesignChange}
              />
            </div>
          )}
          {!analyzing && analysisResult && payload?.authenticity && (
            <AuthenticityCard authenticity={payload.authenticity} />
          )}
        </div>
      )}
    </Card>
  );
}
