import type * as React from 'react';
import { RotateCcw } from 'lucide-react';
import type { CVPhotoSettings, PhotoFrameStyle } from '@/types';
import { Button, Select, Slider, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { BorderColorPicker } from './border-color-picker';
import { ALIGNMENT_OPTION_KEYS, FRAME_OPTION_KEYS } from './constants';

export interface FramingControlsProps {
  showVisibilityToggle: boolean;
  draftSettings: CVPhotoSettings;
  setDraftSettings: React.Dispatch<React.SetStateAction<CVPhotoSettings>>;
}

/** Precision framing, alignment, crop, border, and grayscale controls for portraits. */
export function FramingControls({
  showVisibilityToggle,
  draftSettings,
  setDraftSettings,
}: FramingControlsProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      {showVisibilityToggle && (
        <Switch
          checked={draftSettings.enabled}
          onCheckedChange={(enabled) =>
            setDraftSettings((prev) => ({
              ...prev,
              enabled,
              frame: enabled && prev.frame === 'none' ? 'rounded' : prev.frame,
            }))
          }
          label={t('photoStudio.displayOnCv')}
          description={t('photoStudio.displayOnCvDesc')}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Select
          label={t('photoStudio.frameShape')}
          value={draftSettings.frame}
          options={FRAME_OPTION_KEYS.map((opt) => ({
            value: opt.value,
            label: t(opt.labelKey),
          }))}
          onChange={(e) =>
            setDraftSettings((prev) => ({
              ...prev,
              frame: e.target.value as PhotoFrameStyle,
              enabled: e.target.value !== 'none',
            }))
          }
        />
        <Select
          label={t('photoStudio.headerAlignment')}
          value={draftSettings.alignment}
          options={ALIGNMENT_OPTION_KEYS.map((opt) => ({
            value: opt.value,
            label: t(opt.labelKey),
          }))}
          onChange={(e) =>
            setDraftSettings((prev) => ({
              ...prev,
              alignment: e.target.value as CVPhotoSettings['alignment'],
            }))
          }
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Slider
          label={t('photoStudio.zoom')}
          value={draftSettings.zoom}
          min={1}
          max={3}
          step={0.05}
          unit="×"
          onChange={(zoom) => setDraftSettings((prev) => ({ ...prev, zoom }))}
        />
        <Slider
          label={t('photoStudio.displaySize')}
          value={draftSettings.sizePx}
          min={48}
          max={140}
          step={2}
          unit="px"
          onChange={(sizePx) => setDraftSettings((prev) => ({ ...prev, sizePx }))}
        />
        <Slider
          label={t('photoStudio.horizontalPan')}
          value={draftSettings.panX}
          min={-100}
          max={100}
          step={2}
          unit="%"
          onChange={(panX) => setDraftSettings((prev) => ({ ...prev, panX }))}
        />
        <Slider
          label={t('photoStudio.verticalPan')}
          value={draftSettings.panY}
          min={-100}
          max={100}
          step={2}
          unit="%"
          onChange={(panY) => setDraftSettings((prev) => ({ ...prev, panY }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
        <Slider
          label={t('photoStudio.borderWidth')}
          value={draftSettings.borderWidthPx}
          min={0}
          max={6}
          step={1}
          unit="px"
          onChange={(borderWidthPx) => setDraftSettings((prev) => ({ ...prev, borderWidthPx }))}
        />
        <BorderColorPicker
          value={draftSettings.borderColor}
          onChange={(borderColor) => setDraftSettings((prev) => ({ ...prev, borderColor }))}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Switch
          checked={draftSettings.grayscale}
          onCheckedChange={(grayscale) => setDraftSettings((prev) => ({ ...prev, grayscale }))}
          label={t('photoStudio.grayscale')}
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            setDraftSettings((prev) => ({
              ...prev,
              zoom: 1,
              panX: 0,
              panY: 0,
            }))
          }
          leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('photoStudio.resetCrop')}
        </Button>
      </div>
    </div>
  );
}
