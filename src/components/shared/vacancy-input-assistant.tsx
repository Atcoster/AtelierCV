import * as React from 'react';
import { Building2, CheckCircle2, ClipboardList, FileText, Globe, Palette, Search, Upload, X } from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, Input, Switch, Textarea } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { DesignRecommendation, JobAnalysis } from '@/types';

export interface VacancyAnalysisResult {
  jobAnalysis: JobAnalysis;
  designRecommendation: DesignRecommendation | null;
  uploadedFileName?: string | null;
}

export interface VacancyInputAssistantProps {
  compact?: boolean;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  onJobTitleChange: (value: string) => void;
  onCompanyNameChange: (value: string) => void;
  onJobDescriptionChange: (value: string) => void;
  analysisResult: VacancyAnalysisResult | null;
  onAnalysisComplete: (result: VacancyAnalysisResult) => void;
  onClearAnalysis?: () => void;
  onAnalyzingChange?: (analyzing: boolean) => void;
  useCompanyDesign: boolean;
  onUseCompanyDesignChange: (checked: boolean) => void;
}

type VacancyMethod = 'url' | 'upload' | 'paste';
type OpportunityResponse = { error?: string; jobAnalysis?: JobAnalysis; designRecommendation?: DesignRecommendation | null; uploadedFileName?: string | null };

const MAX_VACANCY_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTS = ['.pdf', '.docx', '.txt'] as const;

function isValidVacancyFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return file.size > 0 && file.size <= MAX_VACANCY_BYTES && ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
}

export function VacancyInputAssistant(props: VacancyInputAssistantProps) {
  const { compact = false, jobTitle, companyName, jobDescription, analysisResult, useCompanyDesign } = props;
  const { t } = useI18n();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [method, setMethod] = React.useState<VacancyMethod>(compact ? 'paste' : 'url');
  const [jobUrl, setJobUrl] = React.useState('');
  const [companyUrl, setCompanyUrl] = React.useState('');
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const pickFile = (file: File | null | undefined) => {
    if (!file) return;
    if (!isValidVacancyFile(file)) {
      setSelectedFile(null);
      setError(t('create.vacancyFileInvalidError'));
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const clearFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    setError(null);
    const fields = { jobUrl: jobUrl.trim(), jobDescription: jobDescription.trim(), companyUrl: companyUrl.trim(), jobTitle: jobTitle.trim(), companyName: companyName.trim() };
    if (!selectedFile && !fields.jobUrl && !fields.jobDescription && !fields.jobTitle) {
      setError(t('create.analyzeInputRequired'));
      return;
    }
    setAnalyzing(true);
    props.onAnalyzingChange?.(true);
    try {
      let init: RequestInit;
      if (selectedFile) {
        const form = new FormData();
        form.append('file', selectedFile);
        for (const [key, val] of Object.entries(fields)) {
          if (val) form.append(key, val);
        }
        init = { method: 'POST', body: form };
      } else {
        const jsonBody = Object.fromEntries(Object.entries(fields).filter(([, val]) => Boolean(val)));
        init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(jsonBody) };
      }
      const res = await fetch('/api/analyze/opportunity', init);
      const data = (await res.json().catch(() => ({}))) as OpportunityResponse;
      if (!res.ok || !data.jobAnalysis) throw new Error(data.error || t('create.analyzeFailedError'));
      const rec = data.designRecommendation ?? data.jobAnalysis.designRecommendation ?? null;
      if (!fields.jobTitle && data.jobAnalysis.jobTitle) props.onJobTitleChange(data.jobAnalysis.jobTitle);
      if (!fields.companyName && data.jobAnalysis.companyName) props.onCompanyNameChange(data.jobAnalysis.companyName);
      if (!fields.jobDescription && data.jobAnalysis.rawDescription) props.onJobDescriptionChange(data.jobAnalysis.rawDescription);
      props.onAnalysisComplete({ jobAnalysis: data.jobAnalysis, designRecommendation: rec, uploadedFileName: data.uploadedFileName ?? selectedFile?.name ?? null });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('create.analyzeFailedError'));
    } finally {
      setAnalyzing(false);
      props.onAnalyzingChange?.(false);
    }
  };

  const palette = analysisResult?.designRecommendation?.recommendedPalette;
  const methods: { id: VacancyMethod; label: string; icon: React.ReactNode }[] = [
    { id: 'url', label: t('create.vacancyMethodUrl'), icon: <Globe className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'upload', label: t('create.vacancyMethodUpload'), icon: <Upload className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'paste', label: t('create.vacancyMethodPaste'), icon: <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  return (
    <Card surface="tile" padding={compact ? 'sm' : 'lg'} className={cn(compact ? 'space-y-3' : 'space-y-4')}>
      <div role="tablist" aria-label={t('create.jobDescriptionLabel')} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {methods.map((tab) => (
          <button key={tab.id} type="button" role="tab" aria-selected={method === tab.id} onClick={() => setMethod(tab.id)} className={cn('inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 min-h-[40px] sm:min-h-[36px] text-[12.5px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]', method === tab.id ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]' : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]')}>
            {tab.icon}
            <span className="truncate">{tab.label}</span>
          </button>
        ))}
      </div>

      {method === 'url' && (
        <Input label={t('create.jobUrlLabel')} type="url" placeholder={t('create.jobUrlPlaceholder')} leftAddon={<Globe className="h-4 w-4" aria-hidden="true" />} value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} />
      )}
      {method === 'upload' && (
        <div className="space-y-2">
          <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
          <button type="button" onClick={() => fileInputRef.current?.click()} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files?.[0]); }} className={cn('flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]', compact ? 'py-4' : 'py-6', dragging ? 'border-[var(--accent)] bg-[var(--accent-tint)]' : 'border-[var(--border-strong)] bg-[var(--bg-tray)] hover:border-[var(--accent)]')}>
            <Upload className="h-5 w-5 text-[var(--accent-fg)]" aria-hidden="true" />
            <span className="text-[13px] font-medium text-[var(--ink-primary)]">{t('create.vacancyFileDropLabel')}</span>
          </button>
          {selectedFile && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-tint)] px-3 py-2 text-[12.5px] text-[var(--ink-primary)]">
              <span className="inline-flex items-center gap-2 min-w-0 font-medium">
                <FileText className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
                <span className="truncate">{t('create.vacancyFileSelected', { name: selectedFile.name })}</span>
              </span>
              <Button variant="ghost" size="sm" onClick={clearFile} leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}>{t('create.vacancyFileClear')}</Button>
            </div>
          )}
        </div>
      )}
      {method === 'paste' && (
        <Textarea label={t('create.jobDescriptionLabel')} rows={compact ? 3 : 5} placeholder={t('create.jobDescPlaceholder')} value={jobDescription} onChange={(e) => props.onJobDescriptionChange(e.target.value)} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label={t('create.jobTitleLabel')} placeholder={t('create.jobTitlePlaceholder')} value={jobTitle} onChange={(e) => props.onJobTitleChange(e.target.value)} />
        <Input label={t('create.companyLabel')} placeholder={t('create.companyPlaceholder')} value={companyName} onChange={(e) => props.onCompanyNameChange(e.target.value)} />
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-primary)]">
            <Building2 className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
            {t('create.companyStyleSectionTitle')}
          </span>
          <Badge tone="neutral">{t('create.companyStyleOptionalBadge')}</Badge>
        </div>
        <Input type="url" aria-label={t('create.companyUrlLabel')} placeholder={t('create.companyUrlPlaceholder')} leftAddon={<Building2 className="h-4 w-4" aria-hidden="true" />} hint={t('create.companyStyleSectionHint')} value={companyUrl} onChange={(e) => setCompanyUrl(e.target.value)} />
      </div>

      {error && <ErrorBanner title={t('errors.generic')} message={error} onRetry={() => void handleAnalyze()} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {analysisResult && <Badge tone="success"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />{t('create.vacancyReadyBadge')}</Badge>}
          {analysisResult && props.onClearAnalysis && (
            <Button variant="ghost" size="sm" onClick={() => { clearFile(); setError(null); props.onClearAnalysis?.(); }}>{t('create.vacancyClearAnalysis')}</Button>
          )}
        </div>
        <Button variant="secondary" size={compact ? 'sm' : 'md'} loading={analyzing} onClick={() => void handleAnalyze()} leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}>
          {analyzing ? t('create.vacancyAnalyzingBtn') : t('create.vacancyAnalyzeBtn')}
        </Button>
      </div>

      {palette && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Palette className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">{t('create.companyStyleColorsDetected')}</span>
            {[palette.primary, palette.accent, palette.headings].map((hex, idx) => (
              <span key={`${hex}-${idx}`} title={hex} aria-label={hex} className="inline-block h-4 w-4 rounded-full border border-[var(--border-strong)]" style={{ backgroundColor: hex }} />
            ))}
          </div>
          <Switch checked={useCompanyDesign} onCheckedChange={props.onUseCompanyDesignChange} label={t('create.companyStyleToggleLabel')} />
        </div>
      )}
    </Card>
  );
}
