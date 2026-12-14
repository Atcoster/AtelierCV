import { RotateCw } from 'lucide-react';
import { Button, Card, ErrorBanner, Select, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVDocument, JobAnalysis } from '@/types';

interface QualityTargetBarProps {
  cvs: CVDocument[];
  analyses: JobAnalysis[];
  selectedCvId: string;
  selectedAnalysisId: string;
  syncMaster: boolean;
  running: boolean;
  error: string | null;
  onChangeCv: (value: string) => void;
  onChangeAnalysis: (value: string) => void;
  onChangeSyncMaster: (value: boolean) => void;
  onReaudit: () => void;
  onOpenEditor: () => void;
}

export function QualityTargetBar({
  cvs,
  analyses,
  selectedCvId,
  selectedAnalysisId,
  syncMaster,
  running,
  error,
  onChangeCv,
  onChangeAnalysis,
  onChangeSyncMaster,
  onReaudit,
  onOpenEditor,
}: QualityTargetBarProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="sm" className="space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">{t('tools.qualityTitle')}</h3>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('tools.qualityDesc')}</p>
        </div>
        {selectedCvId && (
          <Switch checked={syncMaster} onCheckedChange={onChangeSyncMaster} label={t('tools.qualitySyncMasterLabel')} />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 items-end">
        <Select
          label={t('tools.qualitySelectCvLabel')}
          value={selectedCvId || '__master__'}
          onChange={(e) => onChangeCv(e.target.value)}
          options={[
            { value: '__master__', label: t('tools.qualityTargetMaster') },
            ...cvs.map((cv) => ({
              value: cv.id,
              label: `${cv.title}${cv.targetCompany ? ` (${cv.targetCompany})` : ''}`,
            })),
          ]}
        />
        <Select
          label={t('tools.qualityTargetJobOptional')}
          value={selectedAnalysisId}
          onChange={(e) => onChangeAnalysis(e.target.value)}
          options={[
            { value: '', label: t('tools.qualityNoJobAnalysis') },
            ...analyses.map((a) => ({ value: a.id, label: `${a.companyName} — ${a.jobTitle}` })),
          ]}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="md"
            loading={running}
            onClick={onReaudit}
            leftIcon={<RotateCw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('tools.qualityReauditBtn')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={!selectedCvId}
            onClick={onOpenEditor}
          >
            {t('tools.openInEditor')}
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={onReaudit} retryLabel={t('common.retry')} />}
    </Card>
  );
}
