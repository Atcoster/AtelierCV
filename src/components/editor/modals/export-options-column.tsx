import type * as React from 'react';
import {
  ArrowRight,
  Briefcase,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Globe,
  Mail,
  Printer,
} from 'lucide-react';
import { Button, ErrorBanner, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVDesignConfig, PaperFormat } from '@/types';
import { updatePaperFormat } from '../panels/canvas-helpers';
import { DocxModeSelector, type DocxModeChoice } from './docx-mode-selector';

export type ExportFormat = 'pdf' | 'docx' | 'html' | 'txt' | 'json';

const EXPORT_FORMAT_ITEMS: Array<{
  format: ExportFormat;
  variant: 'primary' | 'outline' | 'secondary';
  labelKey: string;
  extClassName: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  {
    format: 'pdf',
    variant: 'primary',
    labelKey: 'editor.exportFormatPdf',
    extClassName: 'text-[12px] opacity-85',
    Icon: Printer,
  },
  {
    format: 'docx',
    variant: 'outline',
    labelKey: 'editor.exportFormatDocx',
    extClassName: 'text-[12px] text-[var(--ink-muted)]',
    Icon: FileSpreadsheet,
  },
  {
    format: 'html',
    variant: 'outline',
    labelKey: 'editor.exportFormatHtml',
    extClassName: 'text-[12px] text-[var(--ink-muted)]',
    Icon: Globe,
  },
  {
    format: 'txt',
    variant: 'outline',
    labelKey: 'editor.exportFormatTxt',
    extClassName: 'text-[12px] text-[var(--ink-muted)]',
    Icon: FileText,
  },
  {
    format: 'json',
    variant: 'secondary',
    labelKey: 'editor.exportFormatJson',
    extClassName: 'text-[12px] text-[var(--ink-muted)]',
    Icon: FileCode2,
  },
];

export interface ExportOptionsColumnProps {
  cvId: string;
  design: CVDesignConfig;
  docxMode: DocxModeChoice;
  downloadingFormat: ExportFormat | null;
  exportError: string | null;
  onDocxModeChange: (next: DocxModeChoice) => void;
  onDesignChange: (next: CVDesignConfig) => void;
  onRetryExport: () => void;
  onDownload: (format: ExportFormat) => void;
  onNavigateNext: (path: string) => void;
}

/**
 * Right-hand paper format, export format download buttons, and next-step links.
 */
export function ExportOptionsColumn({
  cvId,
  design,
  docxMode,
  downloadingFormat,
  exportError,
  onDocxModeChange,
  onDesignChange,
  onRetryExport,
  onDownload,
  onNavigateNext,
}: ExportOptionsColumnProps) {
  const { t } = useI18n();

  return (
    <div className="order-first lg:order-none space-y-4">
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3">
        <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          {t('editor.exportPageFormat')}
        </h3>
        <Select
          label={t('editor.paperSizeAria')}
          value={design.paperSize.format === 'Letter' ? 'Letter' : 'A4'}
          onChange={(e) =>
            onDesignChange(updatePaperFormat(design, e.target.value as PaperFormat))
          }
          options={[
            { value: 'A4', label: t('editor.exportPaperA4Default') },
            { value: 'Letter', label: t('editor.exportPaperLetter') },
          ]}
        />
      </div>

      <DocxModeSelector
        value={docxMode}
        disabled={downloadingFormat !== null}
        onChange={onDocxModeChange}
      />

      {exportError && (
        <ErrorBanner
          title={t('editor.exportErrorTitle')}
          message={exportError}
          onRetry={onRetryExport}
          retryLabel={t('common.retry')}
        />
      )}

      <div className="space-y-2.5">
        <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          {t('editor.exportDownloadFormats')}
        </h3>

        {EXPORT_FORMAT_ITEMS.map(({ format, variant, labelKey, extClassName, Icon }) => (
          <Button
            key={format}
            variant={variant}
            className="w-full justify-between"
            loading={downloadingFormat === format}
            disabled={downloadingFormat !== null}
            onClick={() => onDownload(format)}
            leftIcon={<Icon className="h-4 w-4" aria-hidden={true} />}
            rightIcon={<span className={extClassName}>.{format}</span>}
          >
            {t(labelKey)}
          </Button>
        ))}
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-2.5">
        <h3 className="text-[13px] font-semibold text-[var(--ink-primary)]">
          {t('editor.exportNextStepsTitle')}
        </h3>
        <div className="space-y-2">
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-between"
            disabled={downloadingFormat !== null}
            onClick={() =>
              onNavigateNext(`/cover-letters?cvId=${encodeURIComponent(cvId)}`)
            }
            rightIcon={
              <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            }
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Mail className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
              <span className="truncate">{t('editor.exportNextCoverLetter')}</span>
            </span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="w-full justify-between"
            disabled={downloadingFormat !== null}
            onClick={() =>
              onNavigateNext(`/applications?new=1&cvId=${encodeURIComponent(cvId)}`)
            }
            rightIcon={
              <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            }
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Briefcase className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
              <span className="truncate">{t('editor.exportNextApplications')}</span>
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
