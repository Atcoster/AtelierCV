import * as React from 'react';
import { Trash2, Upload, User } from 'lucide-react';
import type { CVPhotoSettings, ProfilePhotoConfig } from '@/types';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { getPhotoFrameDimensions, getPhotoImageStyle, resolvePhotoSource } from '../renderer-utils';

export interface CropPreviewStageProps {
  draftConfig: ProfilePhotoConfig;
  draftSettings: CVPhotoSettings;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  uploading: boolean;
  onFileSelected: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRequestRemove: () => void;
}

/** Live cropped portrait preview stage with upload and delete triggers. */
export function CropPreviewStage({
  draftConfig,
  draftSettings,
  fileInputRef,
  uploading,
  onFileSelected,
  onRequestRemove,
}: CropPreviewStageProps) {
  const { t } = useI18n();
  const photoSrc = resolvePhotoSource(draftConfig);
  const frameDim = getPhotoFrameDimensions(
    draftSettings.frame === 'none' ? 'rounded' : draftSettings.frame,
    Math.max(96, draftSettings.sizePx),
  );

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-5">
      <div className="flex h-40 w-40 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)]">
        {photoSrc ? (
          <div
            style={{
              width: `${frameDim.width}px`,
              height: `${frameDim.height}px`,
              borderRadius: frameDim.borderRadius,
              border:
                draftSettings.borderWidthPx > 0
                  ? `${draftSettings.borderWidthPx}px solid ${draftSettings.borderColor}`
                  : undefined,
              overflow: 'hidden',
            }}
          >
            <img
              src={photoSrc}
              alt={draftConfig.alt || t('photoStudio.previewAlt')}
              style={getPhotoImageStyle(draftSettings, draftConfig)}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center px-3 text-[var(--ink-muted)]">
            <User className="h-8 w-8" aria-hidden="true" />
            <span className="text-[12px]">{t('photoStudio.noPortrait')}</span>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={onFileSelected}
      />

      <div className="flex w-full flex-col gap-2">
        <Button
          variant="primary"
          size="sm"
          loading={uploading}
          onClick={() => fileInputRef.current?.click()}
          leftIcon={<Upload className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {photoSrc ? t('photoStudio.replacePhoto') : t('photoStudio.uploadPhoto')}
        </Button>
        {photoSrc && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRequestRemove}
            leftIcon={
              <Trash2 className="h-3.5 w-3.5 text-[var(--semantic-danger)]" aria-hidden="true" />
            }
          >
            {t('photoStudio.removePhoto')}
          </Button>
        )}
      </div>
      <p className="text-[11px] text-[var(--ink-muted)] text-center">
        {t('photoStudio.formatHint')}
      </p>
    </div>
  );
}
