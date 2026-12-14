import type { ContentColumnBox, DetectedPhotoSlot, TracedVectorShape, UniversalCloneSpec, UniversalHeaderBox } from '@/types';
import { pixelMetrics } from './crop';
import { VIEWBOX_H, VIEWBOX_W } from './resample';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function roleIsDark(roleGrid: Uint8Array, idx: number, palette: UniversalCloneSpec['palette']): boolean {
  const code = roleGrid[idx]!;
  const hex = code === 1 ? palette.primary : code === 2 ? palette.accent : code === 3 ? palette.surface : palette.background;
  const n = Number.parseInt(hex.slice(1), 16);
  return pixelMetrics((n >> 16) & 255, (n >> 8) & 255, n & 255).lum < 0.46;
}

export function buildTextInkMask(
  rgba: Uint8ClampedArray, roleGrid: Uint8Array, w: number, h: number,
  photoSlot: DetectedPhotoSlot | undefined, palette: UniversalCloneSpec['palette'],
): Uint8Array {
  const mask = new Uint8Array(w * h);
  const pad = Math.max(4, Math.round(w * 0.015));
  const px0 = photoSlot ? (photoSlot.x / VIEWBOX_W) * w - pad : -1;
  const px1 = photoSlot ? ((photoSlot.x + photoSlot.w) / VIEWBOX_W) * w + pad : -1;
  const py0 = photoSlot ? (photoSlot.y / VIEWBOX_H) * h - pad : -1;
  const py1 = photoSlot ? ((photoSlot.y + photoSlot.h) / VIEWBOX_H) * h + pad : -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (photoSlot && x >= px0 && x <= px1 && y >= py0 && y <= py1) continue;
      const i = y * w + x, p = i * 4;
      const { lum, sat } = pixelMetrics(rgba[p]!, rgba[p + 1]!, rgba[p + 2]!);
      const darkBg = roleIsDark(roleGrid, i, palette);
      if (darkBg ? lum > 0.60 : lum < 0.72 || sat >= 0.26) mask[i] = 1;
    }
  }
  return mask;
}

function findColumnSplit(ink: Uint8Array, roleGrid: Uint8Array, w: number, h: number): { columns: 1 | 2; splitX: number } {
  const yStart = Math.floor(h * 0.38), yEnd = Math.floor(h * 0.90);
  const xMin = Math.floor(w * 0.30), xMax = Math.floor(w * 0.68), railSpan = Math.round(w * 0.10);
  let bestX = Math.floor(w * 0.38), bestScore = Number.POSITIVE_INFINITY, bestRailX = -1, maxRailEdge = 0;

  for (let x = xMin; x <= xMax; x++) {
    let inkHits = 0, edgeTransition = 0, railEdge = 0;
    for (let y = yStart; y < yEnd; y++) {
      const c = roleGrid[y * w + x]!, p = roleGrid[y * w + x - 1]!;
      inkHits += ink[y * w + x]! + ink[y * w + Math.max(0, x - 1)]!;
      if (c !== p) {
        edgeTransition++;
        if ((p === 1 && c === 0 && roleGrid[y * w + Math.max(0, x - railSpan)] === 1) || (c === 1 && p === 0 && roleGrid[y * w + Math.min(w - 1, x + railSpan)] === 1)) railEdge++;
      }
    }
    if (railEdge > maxRailEdge) { maxRailEdge = railEdge; bestRailX = x; }
    const score = inkHits - edgeTransition * 0.8;
    if (score < bestScore) { bestScore = score; bestX = x; }
  }

  const gap = Math.max(4, Math.round(w * 0.017)), minRows = Math.max(6, Math.round(h * 0.024));
  let leftInk = 0, rightInk = 0, leftRows = 0, rightRows = 0;
  for (let y = yStart; y < yEnd; y++) {
    let lRow = 0, rRow = 0;
    for (let x = 0; x < bestX - gap; x++) lRow += ink[y * w + x]!;
    for (let x = bestX + gap; x < w; x++) rRow += ink[y * w + x]!;
    leftInk += lRow; rightInk += rRow;
    if (lRow >= 2) leftRows++; if (rRow >= 2) rightRows++;
  }
  const hasRailSplit = maxRailEdge >= (yEnd - yStart) * 0.45 && bestRailX >= xMin;
  const hasTwoCols = hasRailSplit || (leftInk > (yEnd - yStart) * 0.65 && rightInk > (yEnd - yStart) * 0.65 && leftRows >= minRows && rightRows >= minRows);
  const splitCol = !hasRailSplit ? bestX : leftInk > (yEnd - yStart) * 0.65 && rightInk > (yEnd - yStart) * 0.65 ? bestX : bestRailX;
  return { columns: hasTwoCols ? 2 : 1, splitX: Math.round((splitCol / w) * VIEWBOX_W) };
}

function resolveColBox(
  ink: Uint8Array, roleGrid: Uint8Array, w: number, h: number,
  vbX0: number, vbX1: number, yStartVb: number, palette: UniversalCloneSpec['palette'],
  shapes: TracedVectorShape[],
): ContentColumnBox {
  const xStart = clamp(Math.floor((vbX0 / VIEWBOX_W) * w), 0, w - 1);
  const xEnd = clamp(Math.floor((vbX1 / VIEWBOX_W) * w), xStart + 1, w - 1);
  const y0 = clamp(Math.floor((yStartVb / VIEWBOX_H) * h), 0, h - 1), y1 = Math.floor(h * 0.90);

  let darkPx = 0, totPx = 0, minInkX = xEnd, maxInkX = xStart;
  const counts = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (let y = y0; y < y1; y++) {
    let rowInkCount = 0;
    for (let x = xStart; x <= xEnd; x++) {
      const idx = y * w + x;
      const code = roleGrid[idx]! as 0 | 1 | 2 | 3;
      counts[code]++;
      if (roleIsDark(roleGrid, idx, palette)) darkPx++;
      totPx++;
      if (ink[idx]) rowInkCount++;
    }
    if (rowInkCount >= 2) {
      for (let x = xStart; x <= xEnd; x++) if (ink[y * w + x]) { minInkX = Math.min(minInkX, x); maxInkX = Math.max(maxInkX, x); }
    }
  }
  const isDark = totPx > 0 && darkPx / totPx >= 0.45;
  const maxRole = ([1, 2, 3] as const).find((c) => counts[c] > totPx * 0.45);
  const bgRole: ContentColumnBox['bgRole'] = maxRole === 1 ? 'primary' : maxRole === 2 ? 'accent' : maxRole === 3 ? 'surface' : 'background';

  // Push column margin clear ONLY past narrow tall outer-edge ribbons & outer borders
  let safeX0 = minInkX < maxInkX ? clamp(Math.round((minInkX / w) * VIEWBOX_W) - 8, vbX0 + (isDark ? 34 : 20), vbX1 - 140) : vbX0 + (isDark ? 36 : 24);
  let safeX1 = minInkX < maxInkX ? clamp(Math.round((maxInkX / w) * VIEWBOX_W) + 10, safeX0 + 120, vbX1 - 18) : vbX1 - 20;
  for (const s of shapes) {
    const sw = s.bounds.x1 - s.bounds.x0, sh = s.bounds.y1 - s.bounds.y0;
    if (sw <= 240 && sh >= VIEWBOX_H * 0.40 && s.bounds.x0 <= 14 && s.bounds.x1 < vbX1 - 140 && !isDark) {
      safeX0 = Math.max(safeX0, s.bounds.x1 + 16);
    }
  }
  safeX1 = clamp(Math.max(safeX0 + 120, safeX1), safeX0 + 120, vbX1 - 16);
  safeX0 = clamp(safeX0, vbX0 + (isDark ? 34 : 18), safeX1 - 120);

  return { x0: safeX0, x1: safeX1, yStart: yStartVb, isDark, bgRole };
}

/** Computes collision-free header, column boxes, dividers, and motif styles for any CV layout. */
export function detectUniversalLayoutZones(
  rgba: Uint8ClampedArray, roleGrid: Uint8Array, w: number, h: number,
  photoSlot: DetectedPhotoSlot | undefined, palette: UniversalCloneSpec['palette'], shapes: TracedVectorShape[],
  inkInput?: Uint8Array,
): Pick<UniversalCloneSpec, 'headerBox' | 'columns' | 'leftCol' | 'rightCol' | 'dividerX' | 'headingStyle' | 'timelineStyle' | 'skillStyle'> {
  const ink = inkInput ?? buildTextInkMask(rgba, roleGrid, w, h, photoSlot, palette);
  const { columns, splitX } = findColumnSplit(ink, roleGrid, w, h);

  // Detect whether top banner spans full page width (full-width banner split layout)
  const topBannerShape = shapes.find((s) => s.bounds.y0 <= 40 && s.bounds.x0 <= 40 && s.bounds.x1 >= 850 && s.bounds.y1 >= 260 && s.bounds.y1 <= 560);
  const photoLeft = photoSlot ? photoSlot.x + photoSlot.w / 2 < VIEWBOX_W * 0.5 : false;

  let headerBox: UniversalHeaderBox;
  let leftY = 48, rightY = 48;

  const fullDarkLeft = shapes.find((s) => s.role === 'primary' && s.bounds.x0 <= 12 && s.bounds.x1 >= 220 && s.bounds.x1 <= 480 && s.bounds.y1 - s.bounds.y0 >= VIEWBOX_H * 0.35);
  const bandOnRight = shapes.find((s) => s.role === 'surface' && !s.repeatOnContinuation && s.bounds.y1 - s.bounds.y0 >= 54 && s.bounds.x1 - s.bounds.x0 >= 180 && s.bounds.y0 >= 30 && s.bounds.y1 <= 360 && s.bounds.x0 >= splitX - 40);
  if (topBannerShape) {
    const hdrX1 = photoSlot && !photoLeft ? Math.max(460, photoSlot.x - 28) : 950;
    const hdrX0 = photoSlot && photoLeft ? Math.min(540, photoSlot.x + photoSlot.w + 28) : 44;
    headerBox = { x0: hdrX0, x1: hdrX1, y0: 28, y1: topBannerShape.bounds.y1 + 18, align: 'left', isDark: true, placement: 'top-full', twoToneName: false };
    leftY = topBannerShape.bounds.y1 + 54;
    rightY = leftY;
  } else if (columns === 2 && (photoSlot || bandOnRight || (fullDarkLeft && fullDarkLeft.bounds.y0 < 120))) {
    const hdrOnRight = photoSlot ? photoLeft : true;
    const bandShape = hdrOnRight ? bandOnRight : shapes.find((s) => !s.repeatOnContinuation && s.bounds.y1 - s.bounds.y0 >= 64 && s.bounds.x1 - s.bounds.x0 >= 180 && s.bounds.y0 >= 30 && s.bounds.y1 <= 360 && s.bounds.x1 <= splitX + 40);
    const hx0 = hdrOnRight ? splitX + 36 : 44, hx1 = hdrOnRight ? 956 : splitX - 30;
    const hy0 = bandShape ? bandShape.bounds.y0 + 8 : 34, hy1 = bandShape ? bandShape.bounds.y1 + 16 : 196;
    let darkSamples = 0, totSamples = 0;
    for (let y = Math.floor((hy0 / VIEWBOX_H) * h); y < Math.floor((Math.min(hy1, 180) / VIEWBOX_H) * h); y += 2) {
      for (let x = Math.floor((hx0 / VIEWBOX_W) * w); x < Math.floor((hx1 / VIEWBOX_W) * w); x += 3) {
        if (roleIsDark(roleGrid, y * w + x, palette)) darkSamples++;
        totSamples++;
      }
    }
    const isDarkHdr = totSamples > 0 && darkSamples / totSamples >= 0.45;
    headerBox = {
      x0: hx0, x1: hx1, y0: hy0, y1: hy1,
      align: bandShape?.role === 'surface' ? 'center' : 'left', isDark: isDarkHdr,
      placement: hdrOnRight ? 'main-top' : 'sidebar-top', twoToneName: true,
    };
    const photoBot = photoSlot ? Math.max(240, photoSlot.y + photoSlot.h + 36) : 240;
    if (hdrOnRight) { leftY = photoBot; rightY = headerBox.y1 + 24; }
    else { leftY = headerBox.y1 + 24; rightY = photoBot; }
  } else {
    headerBox = { x0: 48, x1: 952, y0: 36, y1: 210, align: 'left', isDark: roleIsDark(roleGrid, Math.floor(h * 0.1) * w + Math.floor(w * 0.3), palette), placement: 'top-full', twoToneName: false };
    leftY = 232; rightY = 232;
  }

  const leftCol = resolveColBox(ink, roleGrid, w, h, 0, columns === 2 ? splitX : VIEWBOX_W, leftY, palette, shapes);
  const rightCol = columns === 2 ? resolveColBox(ink, roleGrid, w, h, splitX, VIEWBOX_W, rightY, palette, shapes) : undefined;

  if (columns === 2 && rightCol && fullDarkLeft) {
    rightCol.x0 = Math.max(rightCol.x0, fullDarkLeft.bounds.x1 + 22);
    if (fullDarkLeft.bounds.y0 < 120) {
      headerBox.x0 = Math.max(headerBox.x0, fullDarkLeft.bounds.x1 + 22);
    } else if (fullDarkLeft.bounds.y0 >= 400 && leftCol.isDark) {
      leftCol.yStart = Math.max(leftCol.yStart, fullDarkLeft.bounds.y0 + 18);
      if (rightCol.yStart < 450 && photoSlot) rightCol.yStart = Math.max(rightCol.yStart, photoSlot.y + photoSlot.h + 24);
    }
  }
  const fullDarkRight = shapes.find((s) => s.role === 'primary' && s.bounds.x1 >= VIEWBOX_W - 12 && s.bounds.x0 >= 500 && s.bounds.x0 <= 740 && s.bounds.y1 - s.bounds.y0 >= VIEWBOX_H * 0.35);
  if (columns === 2 && rightCol && fullDarkRight) {
    leftCol.x1 = Math.min(leftCol.x1, fullDarkRight.bounds.x0 - 20);
    rightCol.x0 = Math.max(rightCol.x0, fullDarkRight.bounds.x0 + 26);
    rightCol.x1 = Math.max(rightCol.x0 + 120, Math.min(VIEWBOX_W - 22, rightCol.x1));
  }

  const hasPills = shapes.some((s) => s.role === 'accent' && s.bounds.x1 - s.bounds.x0 >= 120 && s.bounds.x1 - s.bounds.x0 <= 360 && s.bounds.y1 - s.bounds.y0 <= 64);
  const hasBars = shapes.some((s) => (s.role === 'primary' || s.role === 'accent') && s.bounds.x1 - s.bounds.x0 >= 320 && s.bounds.y1 - s.bounds.y0 <= 68 && s.bounds.y0 > 350);
  const hasVerticalCapsules = shapes.some((s) => (s.bounds.x1 - s.bounds.x0) <= 36 && (s.bounds.y1 - s.bounds.y0) >= 160 && s.bounds.x0 > 120 && s.bounds.x1 < 880);

  return {
    headerBox, columns, leftCol, rightCol,
    dividerX: columns === 2 && !leftCol.isDark && !(rightCol?.isDark) ? splitX : undefined,
    headingStyle: hasPills ? 'pill' : hasBars ? 'solid-bar' : 'underline',
    timelineStyle: hasVerticalCapsules ? 'capsule-bar' : columns === 2 ? 'dots' : 'none',
    skillStyle: 'competence-bars',
  };
}
