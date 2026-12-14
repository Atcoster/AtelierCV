import React, { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n/context';
import {
  analyzeReferenceImageFile,
  MAX_REFERENCE_IMAGES,
  type ReferenceImageItem,
} from './reference-image-analyzer';
import { ReferenceImageThumbs } from './reference-image-thumbs';

interface ReferenceImageDropzoneProps {
  images: ReferenceImageItem[];
  onChange: (nextImages: ReferenceImageItem[]) => void;
  disabled?: boolean;
  highlightClone?: boolean;
}

export function ReferenceImageDropzone({
  images,
  onChange,
  disabled = false,
  highlightClone = false,
}: ReferenceImageDropzoneProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  async function processFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0 || disabled) return;
    const remaining = MAX_REFERENCE_IMAGES - images.length;
    if (remaining <= 0) {
      setUploadError(t('templates.aiStudio.refImagesLimitError', { max: MAX_REFERENCE_IMAGES }));
      return;
    }
    setProcessing(true);
    setUploadError(null);
    const next: ReferenceImageItem[] = [...images];
    try {
      for (const file of files.slice(0, remaining)) next.push(await analyzeReferenceImageFile(file));
      if (files.length > remaining) setUploadError(t('templates.aiStudio.refImagesLimitError', { max: MAX_REFERENCE_IMAGES }));
      onChange(next);
    } catch {
      setUploadError(t('templates.aiStudio.refImagesTypeError'));
    } finally {
      setProcessing(false);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (!disabled && e.dataTransfer.files?.length) void processFiles(e.dataTransfer.files);
  }

  const detectedColors = Array.from(
    new Set(
      images
        .flatMap((img) => [img.visualHints.sidebarBgHex, img.visualHints.primaryHex, img.visualHints.topBannerHex ?? img.visualHints.accentCardHex ?? img.visualHints.accentHex])
        .filter((hex): hex is string => Boolean(hex)),
    ),
  ).slice(0, 4);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            {t('templates.aiStudio.refImagesLabel')}
          </span>
          {highlightClone && (
            <Badge tone="accent">{t('create.cloneHighlightBadge')}</Badge>
          )}
        </div>
        {detectedColors.length > 0 && (
          <div className="flex items-center gap-1" aria-label={t('templates.aiStudio.refPaletteDetected')}>
            <span className="text-[11px] text-[var(--ink-muted)]">{t('templates.aiStudio.refPaletteDetected')}</span>
            {detectedColors.map((hex) => (
              <span key={hex} title={hex} className="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)]" style={{ backgroundColor: hex }} />
            ))}
          </div>
        )}
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={cn(
          'rounded-lg border border-dashed p-2 transition-colors',
          dragActive
            ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
            : highlightClone
              ? 'border-[var(--accent)] bg-[var(--accent-tint)]/35 ring-1 ring-[var(--accent)]/35'
              : 'border-[var(--border-strong)] bg-[var(--bg-tray)]',
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf,.pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) { void processFiles(e.target.files); e.target.value = ''; }
          }}
        />

        <ReferenceImageThumbs
          images={images}
          disabled={disabled}
          onRemove={(id) => {
            setUploadError(null);
            onChange(images.filter((i) => i.id !== id));
          }}
        />

        <button
          type="button"
          disabled={disabled || processing || images.length >= MAX_REFERENCE_IMAGES}
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-1.5 rounded py-1 text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] disabled:opacity-50"
        >
          <ImagePlus className="h-3.5 w-3.5 text-[var(--accent-fg)]" />
          <span>
            {processing
              ? t('templates.aiStudio.refImagesAnalyzing')
              : t('templates.aiStudio.refImagesDropCta', { count: images.length, max: MAX_REFERENCE_IMAGES })}
          </span>
        </button>
      </div>

      {uploadError && <p className="text-[11px] font-medium text-[var(--semantic-danger)]">{uploadError}</p>}
    </div>
  );
}
