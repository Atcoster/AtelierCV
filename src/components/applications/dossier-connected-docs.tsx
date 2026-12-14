import * as React from 'react';
import { Link } from 'react-router';
import { FileDown, FilePlus2, FileText, Link2, Loader2, Mail, MailPlus } from 'lucide-react';
import type { CoverLetter, CVDocument, JobAnalysis } from '@/types';
import { Button, Select, useToast } from '@/components/ui';
import { triggerExportDownload } from '@/components/dashboard/formatters';
import { useI18n } from '@/lib/i18n';
import { DossierAnalysisCard } from './dossier-analysis-card';
import type { AnalysisMatchStats } from './dossier-helpers';

export interface DossierConnectedDocsProps {
  cvId: string;
  coverLetterId: string;
  jobAnalysisId: string;
  cvs: CVDocument[];
  coverLetters: CoverLetter[];
  analyses: JobAnalysis[];
  selectedCv?: CVDocument;
  selectedLetter?: CoverLetter;
  selectedAnalysis?: JobAnalysis;
  analysisMatch: AnalysisMatchStats | null;
  createTailoredCvHref: string;
  generateCoverLetterHref: string;
  onChangeCv: (value: string) => void;
  onChangeLetter: (value: string) => void;
  onChangeAnalysis: (value: string) => void;
}

export function DossierConnectedDocs({
  cvId,
  coverLetterId,
  jobAnalysisId,
  cvs,
  coverLetters,
  analyses,
  selectedCv,
  selectedLetter,
  selectedAnalysis,
  analysisMatch,
  createTailoredCvHref,
  generateCoverLetterHref,
  onChangeCv,
  onChangeLetter,
  onChangeAnalysis,
}: DossierConnectedDocsProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [exportingPacket, setExportingPacket] = React.useState(false);

  const handleDownloadPacket = async () => {
    if (!selectedCv || !selectedLetter || exportingPacket) return;
    setExportingPacket(true);
    try {
      await triggerExportDownload(
        `/api/cvs/${selectedCv.id}/export?format=pdf`,
        `${selectedCv.title || 'resume'}.pdf`,
        { method: 'POST' },
      );
      await triggerExportDownload(
        `/api/cover-letters/${selectedLetter.id}/export?format=pdf`,
        `${selectedLetter.title || 'cover-letter'}.pdf`,
        { method: 'POST' },
      );
      pushToast({
        tone: 'success',
        title: t('applications.packetExportSuccessTitle'),
        description: t('applications.packetExportSuccessDesc'),
      });
    } catch (error) {
      pushToast({
        tone: 'error',
        title: t('applications.packetExportFailedTitle'),
        description: error instanceof Error ? error.message : t('errors.generic'),
      });
    } finally {
      setExportingPacket(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="border-b border-[var(--border-hairline)] pb-2">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
          <h3 className="text-[14px] font-semibold tracking-tight text-[var(--ink-primary)]">
            {t('applications.sectionConnectedDocs')}
          </h3>
        </div>
        <p className="mt-1 text-[12.5px] text-[var(--ink-secondary)]">
          {t('applications.linkedDocsHint')}
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3">
        <Select
          label={t('applications.linkedCvLabel')}
          value={cvId}
          onChange={(e) => onChangeCv(e.target.value)}
          options={[
            { value: '', label: t('applications.noneLinked') },
            ...cvs.map((cv) => ({ value: cv.id, label: cv.title })),
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          {selectedCv && (
            <Link
              to={`/editor/${selectedCv.id}`}
              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-3 text-[13px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors duration-150"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('applications.openCvButton')}</span>
            </Link>
          )}
          <Link
            to={createTailoredCvHref}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tile)] px-3 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-canvas)] transition-colors duration-150"
          >
            <FilePlus2 className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
            <span>{t('applications.createTailoredCvButton')}</span>
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3">
        <Select
          label={t('applications.linkedLetterLabel')}
          value={coverLetterId}
          onChange={(e) => onChangeLetter(e.target.value)}
          options={[
            { value: '', label: t('applications.noneLinked') },
            ...coverLetters.map((cl) => ({ value: cl.id, label: cl.title })),
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          {selectedLetter && (
            <Link
              to={`/cover-letters/${selectedLetter.id}`}
              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] px-3 text-[13px] font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors duration-150"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('applications.openLetterButton')}</span>
            </Link>
          )}
          <Link
            to={generateCoverLetterHref}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tile)] px-3 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-canvas)] transition-colors duration-150"
          >
            <MailPlus className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
            <span>{t('applications.generateCoverLetterButton')}</span>
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3">
        <Select
          label={t('applications.savedJobAnalysisLabel')}
          value={jobAnalysisId}
          onChange={(e) => onChangeAnalysis(e.target.value)}
          options={[
            { value: '', label: t('applications.noneLinked') },
            ...analyses.map((a) => ({
              value: a.id,
              label: `${a.companyName} — ${a.jobTitle}`,
            })),
          ]}
        />
        {selectedAnalysis && (
          <DossierAnalysisCard
            selectedAnalysis={selectedAnalysis}
            analysisMatch={analysisMatch}
          />
        )}
      </div>

      {selectedCv && selectedLetter && (
        <div className="flex items-center justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={exportingPacket}
            onClick={() => {
              void handleDownloadPacket();
            }}
            className="gap-1.5 min-h-[44px] sm:min-h-[38px]"
          >
            {exportingPacket ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FileDown className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
            )}
            <span>{t('applications.downloadPacketButton')}</span>
          </Button>
        </div>
      )}
    </section>
  );
}
