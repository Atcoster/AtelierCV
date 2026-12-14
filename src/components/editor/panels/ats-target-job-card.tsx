import * as React from 'react';
import { useNavigate } from 'react-router';
import { Briefcase, ChevronDown, ChevronUp, CopyPlus } from 'lucide-react';
import type { CareerProfile, JobAnalysis } from '@/types';
import { Badge, Button, Card, useToast } from '@/components/ui';
import {
  VacancyInputAssistant,
  type VacancyAnalysisResult,
} from '@/components/shared/vacancy-input-assistant';
import { useI18n } from '@/lib/i18n';

export interface ATSTargetJobCardProps {
  cvId: string;
  profile: CareerProfile;
  jobAnalysis: JobAnalysis | null;
  onJobLinked: (nextJob: JobAnalysis) => void;
}

/**
 * Collapsible target-vacancy linker inside the Editor ATS tab so keyword audits and
 * tailoring suggestions always reflect a real employer job description.
 */
export function ATSTargetJobCard({
  cvId,
  profile,
  jobAnalysis,
  onJobLinked,
}: ATSTargetJobCardProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [expanded, setExpanded] = React.useState(false);
  const [jobTitle, setJobTitle] = React.useState(jobAnalysis?.jobTitle ?? '');
  const [companyName, setCompanyName] = React.useState(jobAnalysis?.companyName ?? '');
  const [jobDescription, setJobDescription] = React.useState(jobAnalysis?.rawDescription ?? '');
  const [useCompanyDesign, setUseCompanyDesign] = React.useState(false);
  const [tailoringCopy, setTailoringCopy] = React.useState(false);

  const analysisResult: VacancyAnalysisResult | null = jobAnalysis
    ? { jobAnalysis, designRecommendation: jobAnalysis.designRecommendation }
    : null;

  const handleAnalysisComplete = async (result: VacancyAnalysisResult) => {
    try {
      const res = await fetch(`/api/cvs/${cvId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobAnalysisId: result.jobAnalysis.id,
          targetRole: result.jobAnalysis.jobTitle,
          targetCompany: result.jobAnalysis.companyName,
        }),
      });
      if (!res.ok) throw new Error(t('errors.saveFailed'));
      onJobLinked(result.jobAnalysis);
      setExpanded(false);
      pushToast({
        tone: 'success',
        title: t('checker.targetJobLinkedTitle'),
        description: `${result.jobAnalysis.jobTitle} — ${result.jobAnalysis.companyName}`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('errors.saveFailed'),
        description: err instanceof Error ? err.message : t('errors.generic'),
      });
    }
  };

  const handleTailorCopy = async () => {
    if (!jobAnalysis || tailoringCopy) return;
    setTailoringCopy(true);
    try {
      const res = await fetch('/api/cvs/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          jobAnalysisId: jobAnalysis.id,
          targetRole: jobAnalysis.jobTitle,
          targetCompany: jobAnalysis.companyName,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        cv?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.cv) throw new Error(data.error || t('errors.generic'));
      navigate(`/editor/${data.cv.id}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('errors.generic'),
        description: err instanceof Error ? err.message : t('errors.generic'),
      });
    } finally {
      setTailoringCopy(false);
    }
  };

  return (
    <Card surface="tile" padding="sm" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Briefcase className="h-3.5 w-3.5 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
          <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
            {jobAnalysis
              ? `${jobAnalysis.jobTitle || t('dashboard.generalRole')}${jobAnalysis.companyName ? ` · ${jobAnalysis.companyName}` : ''}`
              : t('checker.targetJobNoneTitle')}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {jobAnalysis && (
            <Badge tone="accent">{t('checker.targetJobLinkedBadge')}</Badge>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={expanded}
            onClick={() => setExpanded((p) => !p)}
            rightIcon={
              expanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {jobAnalysis ? t('common.edit') : t('checker.targetJobAddBtn')}
          </Button>
        </div>
      </div>

      {jobAnalysis && !expanded && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          loading={tailoringCopy}
          leftIcon={<CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() => void handleTailorCopy()}
        >
          {t('checker.tailorCopyButton')}
        </Button>
      )}

      {expanded && (
        <VacancyInputAssistant
          compact
          jobTitle={jobTitle}
          companyName={companyName}
          jobDescription={jobDescription}
          onJobTitleChange={setJobTitle}
          onCompanyNameChange={setCompanyName}
          onJobDescriptionChange={setJobDescription}
          analysisResult={analysisResult}
          onAnalysisComplete={(res) => void handleAnalysisComplete(res)}
          useCompanyDesign={useCompanyDesign}
          onUseCompanyDesignChange={setUseCompanyDesign}
        />
      )}
    </Card>
  );
}
