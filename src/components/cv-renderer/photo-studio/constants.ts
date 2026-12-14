import type { CVPhotoSettings, PhotoFrameStyle, ProfilePhotoConfig } from '@/types';

export const DEFAULT_PHOTO_SETTINGS: CVPhotoSettings = {
  enabled: true,
  frame: 'rounded',
  sizePx: 84,
  zoom: 1,
  panX: 0,
  panY: 0,
  borderWidthPx: 1,
  borderColor: '#D6D0C4',
  alignment: 'left',
  grayscale: false,
};

export const FRAME_OPTION_KEYS: Array<{ value: PhotoFrameStyle; labelKey: string }> = [
  { value: 'none', labelKey: 'photoStudio.frameNone' },
  { value: 'circle', labelKey: 'photoStudio.frameCircle' },
  { value: 'square', labelKey: 'photoStudio.frameSquare' },
  { value: 'rounded', labelKey: 'photoStudio.frameRounded' },
  { value: 'editorial-portrait', labelKey: 'photoStudio.frameEditorial' },
  { value: 'compact-headshot', labelKey: 'photoStudio.frameCompact' },
  { value: 'arch-bottom', labelKey: 'photoStudio.frameArch' },
];

export const ALIGNMENT_OPTION_KEYS: Array<{
  value: CVPhotoSettings['alignment'];
  labelKey: string;
}> = [
  { value: 'left', labelKey: 'photoStudio.alignLeft' },
  { value: 'center', labelKey: 'photoStudio.alignCenter' },
  { value: 'right', labelKey: 'photoStudio.alignRight' },
];

export const BORDER_COLOR_PRESETS = [
  { labelKey: 'photoStudio.presetStone', value: '#D6D0C4' },
  { labelKey: 'photoStudio.presetForest', value: '#1B4332' },
  { labelKey: 'photoStudio.presetSlate', value: '#475569' },
  { labelKey: 'photoStudio.presetInk', value: '#181613' },
];

/** Builds initial CV photo settings from saved settings or profile crop defaults. */
export function buildInitialPhotoSettings(
  photoConfig: ProfilePhotoConfig,
  photoSettings?: CVPhotoSettings,
): CVPhotoSettings {
  return (
    photoSettings ?? {
      ...DEFAULT_PHOTO_SETTINGS,
      zoom: photoConfig.cropZoom || 1,
      panX: photoConfig.cropX || 0,
      panY: photoConfig.cropY || 0,
    }
  );
}
