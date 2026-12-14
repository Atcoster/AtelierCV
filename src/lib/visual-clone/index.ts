import type { UniversalCloneSpec } from '@/types';
import { pixelMetrics } from './crop';
import { cropAndResampleSheet, VIEWBOX_H, VIEWBOX_W } from './resample';
import { detectAndMaskPhotoSlot } from './photo-detector';
import { segmentStructuralShapes } from './color-segment';
import { traceRoleMaskToShapes } from './contour-tracer';
import { buildTextInkMask, detectUniversalLayoutZones } from './layout-zones';
import { detectUniversalPieces } from './piece-detector';

export interface UniversalCloneAnalysis {
  universalClone: UniversalCloneSpec;
  primaryHex: string;
  accentHex: string;
  isDarkCanvas: boolean;
  sidebarPosition: 'left' | 'right' | 'none';
  sidebarWidthPercent: number;
  hasDarkSidebar: boolean;
  sidebarBgHex?: string;
  hasPhoto: boolean;
  photoFrame?: 'none' | 'circle' | 'rounded' | 'square' | 'arch-bottom';
  density: 'compact' | 'balanced' | 'airy';
}

/**
 * Runs 100% local, free vector-shape tracing + XY-cut layout zone detection on any reference CV image.
 */
export function analyzeUniversalCloneFromRgba(
  srcRgba: Uint8ClampedArray,
  srcW: number,
  srcH: number,
): UniversalCloneAnalysis {
  const { rgba, w, h } = cropAndResampleSheet(srcRgba, srcW, srcH);
  const { cleanRgba, photoSlot } = detectAndMaskPhotoSlot(rgba, w, h);
  const segmented = segmentStructuralShapes(cleanRgba, w, h);

  const allShapes = [
    ...traceRoleMaskToShapes(segmented.roleMasks.surface, w, h, 'surface', segmented.roleHexes.surface),
    ...traceRoleMaskToShapes(segmented.roleMasks.primary, w, h, 'primary', segmented.roleHexes.primary),
    ...traceRoleMaskToShapes(segmented.roleMasks.accent, w, h, 'accent', segmented.roleHexes.accent),
  ];

  const ink = buildTextInkMask(rgba, segmented.roleGrid, w, h, photoSlot, segmented.palette);
  const zones = detectUniversalLayoutZones(
    rgba,
    segmented.roleGrid,
    w,
    h,
    photoSlot,
    segmented.palette,
    allShapes,
    ink,
  );
  const pieces = detectUniversalPieces({
    allShapes,
    rgba,
    ink,
    w,
    h,
    headerBox: zones.headerBox,
    columns: zones.columns,
    leftCol: zones.leftCol,
    rightCol: zones.rightCol,
    palette: segmented.palette,
  });
  if (pieces.headerAlign) zones.headerBox.align = pieces.headerAlign;
  if (pieces.headerNameStyle) zones.headerBox.nameStyle = pieces.headerNameStyle;
  const { headerAlign: _omitAlign, headerNameStyle: _omitNameStyle, ...pieceFields } = pieces;
  void _omitAlign;
  void _omitNameStyle;

  // Separate static architectural backdrop shapes from flowing body pills/cards (prevents real text collisions)
  const shapes = allShapes
    .filter((s) => {
      const { x0, y0, x1, y1 } = s.bounds;
      const sw = x1 - x0, sh = y1 - y0;
      const touchesSideEdge = x0 <= 24 || x1 >= VIEWBOX_W - 24;
      const isTopBannerOrCorner = touchesSideEdge && y0 <= 20 && (sw >= VIEWBOX_W * 0.12 || sh >= 120);
      const isVerticalRailOrFrame = (touchesSideEdge && sh >= VIEWBOX_H * 0.30) || (sh >= VIEWBOX_H * 0.35 && sw >= 120);
      const isColoredFooterBand =
        y1 >= VIEWBOX_H - 18 && sh <= 180 && sw >= VIEWBOX_W * 0.25 && !(sh < 32 && sw > 850);
      const isPortraitBackdrop =
        Boolean(photoSlot && y1 <= 420 && x1 >= photoSlot.x - 24 && x0 <= photoSlot.x + photoSlot.w + 24 && y0 <= 20 && sw >= 140);
      return isTopBannerOrCorner || isVerticalRailOrFrame || isColoredFooterBand || isPortraitBackdrop;
    })
    .slice(0, 64);

  const bgNum = Number.parseInt(segmented.palette.background.slice(1), 16);
  const isDarkCanvas = pixelMetrics((bgNum >> 16) & 255, (bgNum >> 8) & 255, bgNum & 255).lum < 0.34;
  const darkCol = zones.leftCol.isDark ? 'left' : zones.rightCol?.isDark ? 'right' : 'none';
  const sidebarPosition: 'left' | 'right' | 'none' = zones.columns === 1 ? 'none' : darkCol === 'right' ? 'right' : 'left';
  const rawSplit = zones.rightCol ? Math.round((zones.leftCol.x1 / VIEWBOX_W) * 100) : 35;
  const sidebarWidthPercent = Math.max(28, Math.min(44, sidebarPosition === 'right' ? 100 - rawSplit : rawSplit));

  // Estimate visual density from center body ink ratio
  let inkPx = 0, centerTot = 0;
  for (let y = Math.floor(h * 0.25); y < Math.floor(h * 0.85); y++) {
    for (let x = Math.floor(w * 0.42); x < Math.floor(w * 0.88); x++) {
      const p = (y * w + x) * 4;
      const { lum } = pixelMetrics(rgba[p]!, rgba[p + 1]!, rgba[p + 2]!);
      if (lum < 0.72) inkPx++;
      centerTot++;
    }
  }
  const inkRatio = centerTot > 0 ? inkPx / centerTot : 0.2;
  const density: UniversalCloneAnalysis['density'] = inkRatio > 0.32 ? 'compact' : inkRatio < 0.14 ? 'airy' : 'balanced';

  const universalClone: UniversalCloneSpec = {
    version: 1,
    viewBoxW: VIEWBOX_W,
    viewBoxH: VIEWBOX_H,
    shapes,
    ...(photoSlot ? { photoSlot } : {}),
    ...zones,
    ...pieceFields,
    palette: segmented.palette,
  };

  return {
    universalClone,
    primaryHex: segmented.palette.primary,
    accentHex: segmented.palette.accent,
    isDarkCanvas,
    sidebarPosition,
    sidebarWidthPercent,
    hasDarkSidebar: darkCol !== 'none',
    sidebarBgHex: darkCol !== 'none' ? segmented.palette.primary : undefined,
    hasPhoto: Boolean(photoSlot),
    photoFrame: photoSlot?.frame,
    density,
  };
}
