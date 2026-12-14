import * as React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button, Card, ErrorBanner, Textarea } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { LinkedInExportGuide } from '../linkedin-export-guide';
import { ImportProgressBar, UploadDropzone } from './upload-dropzone';

export interface UploadImportCardProps {
  cvInputMode: 'file' | 'paste';
  cvText: string;
  dragActive: boolean;
  cvFile: File | null;
  uploadProgress: number;
  uploadStageLabel: string;
  cvLoading: boolean;
  cvError: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onInputModeChange: (mode: 'file' | 'paste') => void;
  onCvTextChange: (text: string) => void;
  onDragActiveChange: (active: boolean) => void;
  onDismissError: () => void;
  onFileSelected: (file: File) => void;
  onUploadFile: () => void;
  onPasteSubmit: () => void;
}

export function UploadImportCard({
  cvInputMode,
  cvText,
  dragActive,
  cvFile,
  uploadProgress,
  uploadStageLabel,
  cvLoading,
  cvError,
  fileInputRef,
  onInputModeChange,
  onCvTextChange,
  onDragActiveChange,
  onDismissError,
  onFileSelected,
  onUploadFile,
  onPasteSubmit,
}: UploadImportCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="md" className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h3 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('create.importExistingCvTitle')}
          </h3>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {t('create.importExistingCvDesc')}
          </p>
        </div>
        <div
          role="tablist"
          aria-label={t('create.importExistingCvTitle')}
          className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-0.5 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={cvInputMode === 'file'}
            onClick={() => onInputModeChange('file')}
            className={cn(
              'rounded-md px-2.5 min-h-[44px] sm:min-h-[32px] text-[12.5px] font-medium transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
              cvInputMode === 'file'
                ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
            )}
          >
            {t('create.tabUploadFile')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cvInputMode === 'paste'}
            onClick={() => onInputModeChange('paste')}
            className={cn(
              'rounded-md px-2.5 min-h-[44px] sm:min-h-[32px] text-[12.5px] font-medium transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
              cvInputMode === 'paste'
                ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
            )}
          >
            {t('create.tabPasteCvText')}
          </button>
        </div>
      </div>

      {cvError && (
        <ErrorBanner
          title={t('create.uploadIssueTitle')}
          message={cvError}
          onRetry={onDismissError}
          retryLabel={t('create.dismiss')}
        />
      )}

      {cvInputMode === 'file' ? (
        <div className="space-y-3.5">
          <UploadDropzone
            cvFile={cvFile}
            cvLoading={cvLoading}
            dragActive={dragActive}
            fileInputRef={fileInputRef}
            onDragActiveChange={onDragActiveChange}
            onFileSelected={onFileSelected}
            onExtractClick={onUploadFile}
          />
          {cvLoading && (
            <ImportProgressBar stageLabel={uploadStageLabel} progress={uploadProgress} />
          )}
          <div className="border-t border-[var(--border-hairline)] pt-3">
            <LinkedInExportGuide />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Textarea
            label={t('create.pasteCvLabel')}
            rows={7}
            placeholder={t('create.pasteCvPlaceholder')}
            value={cvText}
            onChange={(e) => onCvTextChange(e.target.value)}
          />
          <div className="flex justify-end">
            <Button
              variant="primary"
              size="sm"
              onClick={onPasteSubmit}
              loading={cvLoading}
              disabled={cvText.trim().length < 20}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t('create.extractAndInspect')}
            </Button>
          </div>
          {cvLoading && (
            <ImportProgressBar stageLabel={uploadStageLabel} progress={uploadProgress} />
          )}
        </div>
      )}
    </Card>
  );
}
