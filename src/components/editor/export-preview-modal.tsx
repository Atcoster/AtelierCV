import * as React from 'react';
import { useNavigate } from 'react-router';
import { triggerExportDownload } from '@/components/dashboard/formatters';
import { Button, Dialog, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, CVDesignConfig } from '@/types';
import type { DocxModeChoice } from './modals/docx-mode-selector';
import {
  ExportOptionsColumn,
  type ExportFormat,
} from './modals/export-options-column';
import { ExportPreviewSheet } from './modals/export-preview-sheet';

export interface ExportPreviewModalProps {
  open: boolean;
  onClose: () => void;
  cvId: string;
  cvTitle: string;
  profile: CareerProfile;
  design: CVDesignConfig;
  onDesignChange: (next: CVDesignConfig) => void;
  onEnsureSaved: () => Promise<boolean>;
}

/**
 * Modal for previewing print pagination, adjusting paper format, and downloading CV exports.
 */
export function ExportPreviewModal({
  open,
  onClose,
  cvId,
  cvTitle,
  profile,
  design,
  onDesignChange,
  onEnsureSaved,
}: ExportPreviewModalProps) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [downloadingFormat, setDownloadingFormat] =
    React.useState<ExportFormat | null>(null);
  const [docxMode, setDocxMode] = React.useState<DocxModeChoice>(
    design.atsFriendlyMode ? 'ats' : 'exact',
  );
  const [exportError, setExportError] = React.useState<string | null>(null);
  const [lastFailedFormat, setLastFailedFormat] = React.useState<ExportFormat>('pdf');

  React.useEffect(() => {
    if (open) {
      setDocxMode(design.atsFriendlyMode ? 'ats' : 'exact');
    }
  }, [open, design.atsFriendlyMode]);

  const triggerDownload = async (format: ExportFormat) => {
    setExportError(null);
    setDownloadingFormat(format);

    try {
      const savedOk = await onEnsureSaved();
      if (!savedOk) {
        throw new Error(t('editor.exportSaveBeforeFailed'));
      }

      const safeBase =
        cvTitle
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'atelier-cv';

      const exportUrl =
        format === 'docx'
          ? `/api/cvs/${cvId}/export?format=docx&docxMode=${docxMode}`
          : `/api/cvs/${cvId}/export?format=${format}`;

      const { engine, filename } = await triggerExportDownload(
        exportUrl,
        `${safeBase}.${format}`,
        { method: 'POST' },
      );

      if (format === 'pdf' && engine === 'pdf-lib-fallback') {
        pushToast({
          tone: 'warning',
          title: t('editor.pdfFallbackWarnTitle'),
          description: t('editor.pdfFallbackWarnDesc'),
        });
      } else {
        pushToast({
          tone: 'success',
          title: t('editor.exportSuccessTitle', { format: format.toUpperCase() }),
          description: t('editor.exportSuccessDesc', { filename }),
        });
      }
    } catch (err) {
      setLastFailedFormat(format);
      setExportError(
        err instanceof Error ? err.message : t('editor.exportUnable'),
      );
    } finally {
      setDownloadingFormat(null);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title={t('editor.exportModalTitle')}
      description={t('editor.exportModalDesc')}
      footer={
        <Button variant="outline" onClick={onClose}>
          {t('editor.exportClosePreview')}
        </Button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.85fr] gap-5 items-start">
        <ExportPreviewSheet profile={profile} design={design} />
        <ExportOptionsColumn
          cvId={cvId}
          design={design}
          docxMode={docxMode}
          downloadingFormat={downloadingFormat}
          exportError={exportError}
          onDocxModeChange={setDocxMode}
          onDesignChange={onDesignChange}
          onRetryExport={() => void triggerDownload(lastFailedFormat)}
          onDownload={(format) => void triggerDownload(format)}
          onNavigateNext={(path) => {
            onClose();
            navigate(path);
          }}
        />
      </div>
    </Dialog>
  );
}
