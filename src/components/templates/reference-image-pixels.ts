import type { ReferenceVisualHints } from '@/lib/ai/template-generator';
import { analyzeUniversalCloneFromRgba } from '@/lib/visual-clone';

/**
 * Analyzes any uploaded CV screenshot RGBA buffer locally and builds a universal vector-clone
 * specification (`universalClone`) plus extracted palette and structural summary hints.
 */
export function analyzeRgbaBuffer(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): ReferenceVisualHints {
  const analysis = analyzeUniversalCloneFromRgba(data, w, h);
  const { photoSlot } = analysis.universalClone;
  const photoPosition: ReferenceVisualHints['photoPosition'] = !photoSlot
    ? 'none'
    : photoSlot.x + photoSlot.w / 2 < analysis.universalClone.viewBoxW * 0.5
      ? 'top-left'
      : 'top-right';

  return {
    universalClone: analysis.universalClone,
    primaryHex: analysis.primaryHex,
    accentHex: analysis.accentHex,
    isDarkCanvas: analysis.isDarkCanvas,
    hasTopBanner: analysis.universalClone.headerBox.placement === 'top-full',
    sidebarPosition: analysis.sidebarPosition,
    sidebarWidthPercent: analysis.sidebarWidthPercent,
    hasDarkSidebar: analysis.hasDarkSidebar,
    sidebarBgHex: analysis.sidebarBgHex,
    hasPhoto: analysis.hasPhoto,
    hasTopRightPhoto: photoPosition === 'top-right',
    photoPosition,
    photoFrame: analysis.photoFrame,
    density: analysis.density,
  };
}
