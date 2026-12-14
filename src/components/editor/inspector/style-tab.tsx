import type {
  CVDesignConfig,
  CVIconConfig,
  CVPhotoSettings,
  CVVisibilityConfig,
} from '@/types';
import { StyleDecorationsCard } from './style-decorations-card';
import { StyleIconsCard } from './style-icons-card';
import { StylePhotoCard } from './style-photo-card';

export interface StyleTabProps {
  design: CVDesignConfig;
  visibility: CVVisibilityConfig;
  hasPhoto: boolean;
  onOpenPhotoStudio?: () => void;
  onUpdatePhotoSettings: (patch: Partial<CVPhotoSettings>) => void;
  onUpdateIcons: (patch: Partial<CVIconConfig>) => void;
  onUpdateVisibility: (patch: Partial<CVVisibilityConfig>) => void;
}

/**
 * Style inspector tab composing portrait photo, icon badge, and decoration settings.
 */
export function StyleTab({
  design,
  visibility,
  hasPhoto,
  onOpenPhotoStudio,
  onUpdatePhotoSettings,
  onUpdateIcons,
  onUpdateVisibility,
}: StyleTabProps) {
  return (
    <div className="space-y-4">
      <StylePhotoCard
        photoSettings={design.photoSettings}
        hasPhoto={hasPhoto}
        onOpenPhotoStudio={onOpenPhotoStudio}
        onUpdatePhotoSettings={onUpdatePhotoSettings}
      />
      <StyleIconsCard icons={design.icons} onUpdateIcons={onUpdateIcons} />
      <StyleDecorationsCard
        icons={design.icons}
        visibility={visibility}
        onUpdateIcons={onUpdateIcons}
        onUpdateVisibility={onUpdateVisibility}
      />
    </div>
  );
}
