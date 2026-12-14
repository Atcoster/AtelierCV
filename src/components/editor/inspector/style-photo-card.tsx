import { Camera } from 'lucide-react';
import { Button, Card, Select, Slider, Switch } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVPhotoSettings, PhotoFrameStyle } from '@/types';

export interface StylePhotoCardProps {
  photoSettings: CVPhotoSettings;
  hasPhoto: boolean;
  onOpenPhotoStudio?: () => void;
  onUpdatePhotoSettings: (patch: Partial<CVPhotoSettings>) => void;
}

/**
 * Profile portrait visibility, studio launcher, frame shape, size, and filter card.
 */
export function StylePhotoCard({
  photoSettings,
  hasPhoto,
  onOpenPhotoStudio,
  onUpdatePhotoSettings,
}: StylePhotoCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tray" padding="sm" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
            {t('editor.profilePhoto')}
          </p>
          <p className="text-[11.5px] text-[var(--ink-muted)]">
            {hasPhoto ? t('editor.realPhotoLinked') : t('editor.optionalPortraitSlot')}
          </p>
        </div>
        <Switch
          checked={photoSettings.enabled}
          onCheckedChange={(enabled) =>
            onUpdatePhotoSettings({
              enabled,
              frame:
                enabled && photoSettings.frame === 'none'
                  ? 'circle'
                  : photoSettings.frame,
            })
          }
          aria-label={t('editor.showPhotoAria')}
        />
      </div>

      {onOpenPhotoStudio && (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={onOpenPhotoStudio}
          leftIcon={<Camera className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {hasPhoto ? t('editor.uploadCropPhoto') : t('editor.uploadPortraitPhoto')}
        </Button>
      )}

      <div className="grid grid-cols-1 @[320px]:grid-cols-2 gap-2.5">
        <Select
          label={t('editor.frameShape')}
          value={photoSettings.frame}
          onChange={(e) => {
            const frame = e.target.value as PhotoFrameStyle;
            onUpdatePhotoSettings({
              frame,
              enabled: frame === 'none' ? false : true,
            });
          }}
          options={[
            { value: 'circle', label: t('photoStudio.frameCircle') },
            { value: 'rounded', label: t('photoStudio.frameRounded') },
            { value: 'square', label: t('photoStudio.frameSquare') },
            { value: 'editorial-portrait', label: t('photoStudio.frameEditorial') },
            { value: 'compact-headshot', label: t('photoStudio.frameCompact') },
            { value: 'arch-bottom', label: t('photoStudio.frameArch') },
            { value: 'none', label: t('photoStudio.frameNone') },
          ]}
        />
        <Select
          label={t('editor.alignmentLabel')}
          value={photoSettings.alignment}
          onChange={(e) =>
            onUpdatePhotoSettings({
              alignment: e.target.value as CVPhotoSettings['alignment'],
            })
          }
          options={[
            { value: 'left', label: t('editor.sideLeft') },
            { value: 'center', label: t('editor.sideCenter') },
            { value: 'right', label: t('editor.sideRight') },
          ]}
        />
      </div>

      <Slider
        label={t('editor.photoSize')}
        unit=" px"
        min={48}
        max={140}
        step={2}
        value={photoSettings.sizePx}
        onChange={(val) => onUpdatePhotoSettings({ sizePx: val })}
      />

      <Slider
        label={t('editor.frameBorder')}
        unit=" px"
        min={0}
        max={6}
        step={1}
        value={photoSettings.borderWidthPx}
        onChange={(val) => onUpdatePhotoSettings({ borderWidthPx: val })}
      />

      <Switch
        checked={photoSettings.grayscale}
        onCheckedChange={(grayscale) => onUpdatePhotoSettings({ grayscale })}
        label={t('editor.monochromeFilter')}
      />
    </Card>
  );
}
