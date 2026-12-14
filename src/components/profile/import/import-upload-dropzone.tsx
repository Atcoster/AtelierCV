import { UploadCloud } from 'lucide-react';
import { Button, ErrorBanner, Textarea } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { LinkedInExportGuide } from '@/components/onboarding/linkedin-export-guide';
import {
  ACCEPTED_IMPORT_ATTR,
  IMPORT_FORMAT_PILLS,
  validateImportFile,
} from './import-modal-helpers';

export interface ImportUploadDropzoneProps {
  cvSubMode: 'file' | 'text';
  cvFile: File | null;
  cvText: string;
  cvDragActive: boolean;
  importing: boolean;
  importError: string | null;
  onChangeSubMode: (mode: 'file' | 'text') => void;
  onChangeDragActive: (active: boolean) => void;
  onSelectFile: (file: File) => void;
  onChangeText: (text: string) => void;
  onError: (message: string | null) => void;
  onSubmit: (overrideFile?: File) => void;
}

export function ImportUploadDropzone({
  cvSubMode,
  cvFile,
  cvText,
  cvDragActive,
  importing,
  importError,
  onChangeSubMode,
  onChangeDragActive,
  onSelectFile,
  onChangeText,
  onError,
  onSubmit,
}: ImportUploadDropzoneProps) {
  const { t } = useI18n();

  const handlePickedFile = (file: File | null | undefined) => {
    if (!file) return;
    const err = validateImportFile(file, t);
    if (err) {
      onError(err);
      return;
    }
    onError(null);
    onSelectFile(file);
    onSubmit(file);
  };

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label={t('profile.importButton')}
        className="flex flex-wrap gap-2"
      >
        {(
          [
            { id: 'file', label: t('profile.importSubUploadFile') },
            { id: 'text', label: t('profile.importSubPasteText') },
          ] as const
        ).map((mode) => (
          <button
            key={mode.id}
            type="button"
            role="tab"
            aria-selected={cvSubMode === mode.id}
            onClick={() => {
              onChangeSubMode(mode.id);
              onError(null);
            }}
            className={cn(
              'rounded-lg border px-3 min-h-[44px] sm:min-h-[38px] text-[13px] font-medium transition-colors duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
              cvSubMode === mode.id
                ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
            )}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {importError && <ErrorBanner message={importError} />}

      {cvSubMode === 'file' ? (
        <div className="space-y-4">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              onChangeDragActive(true);
            }}
            onDragLeave={() => onChangeDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              onChangeDragActive(false);
              handlePickedFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center cursor-pointer transition-colors duration-150',
              cvDragActive
                ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-tray)] hover:border-[var(--accent)]',
            )}
          >
            <UploadCloud className="h-7 w-7 text-[var(--accent-fg)]" aria-hidden="true" />
            <span className="text-[14px] font-semibold text-[var(--ink-primary)]">
              {importing
                ? t('profile.extractingCvSections')
                : cvFile
                  ? cvFile.name
                  : t('profile.dropCvModalPrompt')}
            </span>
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
            <span className="text-[12.5px] text-[var(--ink-muted)]">
              {t('profile.maxFileSizeHint')}
            </span>
            <input
              type="file"
              accept={ACCEPTED_IMPORT_ATTR}
              className="sr-only"
              onChange={(e) => {
                const picked = e.target.files?.[0] ?? null;
                e.target.value = '';
                handlePickedFile(picked);
              }}
            />
          </label>

          <div className="border-t border-[var(--border-hairline)] pt-3">
            <LinkedInExportGuide compact />
          </div>
        </div>
      ) : (
        <Textarea
          label={t('profile.importSubPasteText')}
          rows={7}
          placeholder={t('profile.pasteCvModalPlaceholder')}
          value={cvText}
          onChange={(e) => onChangeText(e.target.value)}
        />
      )}

      <div className="flex justify-end">
        <Button
          variant="primary"
          loading={importing}
          disabled={cvSubMode === 'file' ? !cvFile : cvText.trim().length < 20}
          onClick={() => onSubmit()}
        >
          {importing ? t('profile.extractingCvBtn') : t('profile.parseAndReviewCvBtn')}
        </Button>
      </div>
    </div>
  );
}
