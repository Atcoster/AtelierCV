import * as React from 'react';
import { ArrowRight, Upload } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { ACCEPTED_IMPORT_ATTR, IMPORT_FORMAT_PILLS } from './import-file-helpers';

export interface ImportProgressBarProps {
  stageLabel: string;
  progress: number;
}

export function ImportProgressBar({ stageLabel, progress }: ImportProgressBarProps) {
  return (
    <div className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-[var(--ink-primary)]">{stageLabel}</span>
        <span className="tabular-nums text-[var(--ink-muted)]">{progress}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-hairline)]">
        <div
          className="h-full origin-left bg-[var(--accent)] transition-transform duration-200 ease-[var(--ease-atelier)]"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>
    </div>
  );
}

export interface UploadDropzoneProps {
  cvFile: File | null;
  cvLoading: boolean;
  dragActive: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onDragActiveChange: (active: boolean) => void;
  onFileSelected: (file: File) => void;
  onExtractClick: () => void;
}

export function UploadDropzone({
  cvFile,
  cvLoading,
  dragActive,
  fileInputRef,
  onDragActiveChange,
  onFileSelected,
  onExtractClick,
}: UploadDropzoneProps) {
  const { t } = useI18n();

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        onDragActiveChange(true);
      }}
      onDragLeave={() => onDragActiveChange(false)}
      onDrop={(e) => {
        e.preventDefault();
        onDragActiveChange(false);
        const dropped = e.dataTransfer.files?.[0];
        if (dropped) onFileSelected(dropped);
      }}
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors duration-150',
        dragActive
          ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
          : 'border-[var(--border-strong)] bg-[var(--bg-tray)]',
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_IMPORT_ATTR}
        className="sr-only"
        aria-label={t('create.chooseCvFileAria')}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          e.target.value = '';
          if (picked) onFileSelected(picked);
        }}
      />
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--accent-fg)]">
        <Upload className="h-4 w-4" aria-hidden="true" />
      </div>
      {cvFile ? (
        <div className="space-y-0.5">
          <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
            {cvFile.name}
          </p>
          <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
            {cvLoading
              ? t('create.fileSizeExtracting', { size: (cvFile.size / 1024).toFixed(1) })
              : t('create.fileSizeReady', { size: (cvFile.size / 1024).toFixed(1) })}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
            {t('create.dropCvPrompt')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {IMPORT_FORMAT_PILLS.map((fmt) => (
              <span
                key={fmt}
                className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-secondary)]"
              >
                {fmt}
              </span>
            ))}
          </div>
          <p className="text-[12px] text-[var(--ink-muted)]">{t('create.dropCvHint')}</p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={cvLoading}
        >
          {cvFile ? t('create.chooseDifferentFile') : t('create.selectCvFile')}
        </Button>
        {cvFile && (
          <Button
            variant="primary"
            size="sm"
            onClick={onExtractClick}
            loading={cvLoading}
            rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('create.extractAndInspect')}
          </Button>
        )}
      </div>
    </div>
  );
}
