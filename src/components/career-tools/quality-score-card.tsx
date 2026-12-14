import { WandSparkles } from 'lucide-react';
import { Badge, Button, Card, type BadgeTone } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { buildQualityMarkdown, downloadMarkdown } from './markdown-export';
import { ResultHeaderBar, ScoreBar, StatPill } from './tool-metrics-primitives';
import type { CvQualityAuditResult } from './types';

const GRADE_TONE: Record<CvQualityAuditResult['grade'], BadgeTone> = {
  A: 'success',
  B: 'accent',
  C: 'warning',
  D: 'danger',
};

export interface QualityScoreCardProps {
  result: CvQualityAuditResult;
  targetLabel: string;
  autoFixableCount: number;
  needsInputCount: number;
  fixingTarget: string | null;
  onCopySummary: () => void;
  onAutoFixAll: () => void;
}

export function QualityScoreCard({
  result,
  targetLabel,
  autoFixableCount,
  needsInputCount,
  fixingTarget,
  onCopySummary,
  onAutoFixAll,
}: QualityScoreCardProps) {
  const { t } = useI18n();
  const scoreTone = result.score >= 85 ? 'success' : result.score >= 70 ? 'accent' : result.score >= 55 ? 'warning' : 'danger';

  return (
    <Card surface="tray" padding="sm" className="space-y-2.5">
      <ResultHeaderBar
        modeLabel={`${t('tools.qualityGradeLabel')}: ${result.grade}`}
        modeTone={GRADE_TONE[result.grade]}
        onCopy={onCopySummary}
        onExportMarkdown={() => downloadMarkdown(buildQualityMarkdown(result, targetLabel), targetLabel, 'cv-quality-audit')}
        extraActions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={GRADE_TONE[result.grade]} className="font-mono tabular-nums">{result.score}/100</Badge>
            {autoFixableCount > 0 && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={fixingTarget === 'all-safe'}
                disabled={Boolean(fixingTarget)}
                onClick={onAutoFixAll}
                leftIcon={<WandSparkles className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {fixingTarget === 'all-safe' ? t('tools.qualityAutoFixing') : t('tools.qualityAutoFixAll', { count: autoFixableCount })}
              </Button>
            )}
          </div>
        }
      />
      <ScoreBar label={`${t('tools.qualityScoreLabel')} (${result.grade})`} score={result.score} tone={scoreTone} />
      <div className="flex flex-wrap items-center gap-2">
        <StatPill label={t('checker.checksTitle')} value={`${result.passedChecks}/${result.totalChecks}`} tone={result.passedChecks === result.totalChecks ? 'success' : 'accent'} />
        <StatPill label={t('tools.qualityAutoFixableCount')} value={autoFixableCount} tone={autoFixableCount === 0 ? 'success' : 'accent'} />
        <StatPill label={t('tools.qualityNeedsInputCount')} value={needsInputCount} tone={needsInputCount === 0 ? 'success' : 'warning'} />
        <StatPill label={t('tools.qualityWordCountLabel')} value={`${result.wordCount} (${t('tools.qualityEstPages', { pages: result.estimatedPages })})`} />
      </div>
    </Card>
  );
}
