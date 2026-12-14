import * as React from 'react';
import type { CVPhotoSettings, ProfilePhotoConfig } from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { buildInitialPhotoSettings } from './constants';
import { convertWebpToPngFile } from './image-convert';

interface UsePhotoStudioParams {
  open: boolean;
  photoConfig: ProfilePhotoConfig;
  photoSettings?: CVPhotoSettings;
}

/** Manages draft state, avatar upload/removal requests, and crop sync for PhotoStudioModal. */
export function usePhotoStudio({ open, photoConfig, photoSettings }: UsePhotoStudioParams) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [draftConfig, setDraftConfig] = React.useState<ProfilePhotoConfig>(photoConfig);
  const [draftSettings, setDraftSettings] = React.useState<CVPhotoSettings>(() =>
    buildInitialPhotoSettings(photoConfig, photoSettings),
  );
  const [uploading, setUploading] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setDraftConfig(photoConfig);
    setDraftSettings(buildInitialPhotoSettings(photoConfig, photoSettings));
    setError(null);
  }, [open, photoConfig, photoSettings]);

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError(t('photoStudio.errInvalidFormat'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError(t('photoStudio.errFileTooLarge'));
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const uploadFile = await convertWebpToPngFile(file);
      const formData = new FormData();
      formData.append('file', uploadFile);

      const res = await fetch('/api/assets/avatar', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || t('photoStudio.errUploadFailed'));
      }

      const data = (await res.json()) as {
        assetId?: string;
        asset?: { id?: string };
        url?: string;
        dataUrl?: string;
      };
      const nextAssetId = data.assetId ?? data.asset?.id ?? null;
      const savedUrl =
        data.url ??
        data.dataUrl ??
        (nextAssetId ? `/api/assets/avatar?id=${encodeURIComponent(nextAssetId)}` : null);

      setDraftConfig((prev) => ({
        ...prev,
        assetId: nextAssetId,
        dataUrl: savedUrl,
        cropZoom: 1,
        cropX: 0,
        cropY: 0,
      }));
      setDraftSettings((prev) => ({
        ...prev,
        enabled: true,
        frame: prev.frame === 'none' ? 'rounded' : prev.frame,
        zoom: 1,
        panX: 0,
        panY: 0,
      }));
      pushToast({
        title: t('photoStudio.toastUploadedTitle'),
        description: t('photoStudio.toastUploadedDesc'),
        tone: 'success',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('photoStudio.errUploadGeneric'));
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmRemove = async () => {
    setRemoving(true);
    setError(null);
    try {
      if (draftConfig.assetId) {
        const res = await fetch(
          `/api/assets/avatar?assetId=${encodeURIComponent(draftConfig.assetId)}`,
          { method: 'DELETE' },
        );
        if (!res.ok && res.status !== 404) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error || t('photoStudio.errDeleteFailed'));
        }
      }
      setDraftConfig({
        assetId: null,
        dataUrl: null,
        alt: t('photoStudio.defaultAlt'),
        cropZoom: 1,
        cropX: 0,
        cropY: 0,
      });
      setDraftSettings((prev) => ({
        ...prev,
        enabled: false,
        zoom: 1,
        panX: 0,
        panY: 0,
      }));
      setConfirmRemoveOpen(false);
      pushToast({
        title: t('photoStudio.toastRemovedTitle'),
        description: t('photoStudio.toastRemovedDesc'),
        tone: 'info',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('photoStudio.errRemoveGeneric'));
    } finally {
      setRemoving(false);
    }
  };

  const buildSavedResult = () => {
    const syncedConfig: ProfilePhotoConfig = {
      ...draftConfig,
      cropZoom: draftSettings.zoom,
      cropX: draftSettings.panX,
      cropY: draftSettings.panY,
    };
    return {
      photoConfig: syncedConfig,
      photoSettings: photoSettings ? draftSettings : undefined,
    };
  };

  return {
    fileInputRef,
    draftConfig,
    draftSettings,
    setDraftSettings,
    uploading,
    removing,
    confirmRemoveOpen,
    setConfirmRemoveOpen,
    error,
    setError,
    handleFileSelected,
    handleConfirmRemove,
    buildSavedResult,
  };
}
