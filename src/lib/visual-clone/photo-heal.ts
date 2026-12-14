import type { DetectedPhotoSlot } from '@/types';
import { pixelMetrics, rgbToHex } from './crop';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const pxDist = (d: Uint8ClampedArray, a: number, b: number): number =>
  Math.hypot(d[a]! - d[b]!, d[a + 1]! - d[b + 1]!, d[a + 2]! - d[b + 2]!);

function measureEdgeRibbon(
  src: Uint8ClampedArray, w: number, y: number, fromLeft: boolean,
): { width: number; r: number; g: number; b: number } | null {
  const maxRib = Math.ceil(w * 0.17);
  const eIdx = (y * w + (fromLeft ? 1 : w - 2)) * 4;
  const er = src[eIdx]!, eg = src[eIdx + 1]!, eb = src[eIdx + 2]!;
  const pm = pixelMetrics(er, eg, eb);
  if (pm.lum >= 0.80 && pm.sat < 0.18) return null;
  let width = 0;
  while (width < maxRib) {
    const x = fromLeft ? width : w - 1 - width;
    const i = (y * w + x) * 4;
    if (Math.hypot(src[i]! - er, src[i + 1]! - eg, src[i + 2]! - eb) > 42) break;
    width++;
  }
  if (width < 2 || width > w * 0.16) return null;
  const outX = clamp(fromLeft ? width + 2 : w - 1 - width - 2, 0, w - 1);
  const oi = (y * w + outX) * 4;
  if (pixelMetrics(src[oi]!, src[oi + 1]!, src[oi + 2]!).lum < 0.80) return null;
  return { width, r: er, g: eg, b: eb };
}

function tryHealCurvedRibbon(
  src: Uint8ClampedArray, dst: Uint8ClampedArray, w: number, h: number,
  hx0: number, hy0: number, hx1: number, hy1: number, cx: number, cy: number, rx: number, ry: number,
  frame: DetectedPhotoSlot['frame'], fromLeft: boolean,
): boolean {
  if (fromLeft ? hx0 >= w * 0.24 : hx1 <= w * 0.76) return false;
  const outX = clamp(fromLeft ? hx1 + 3 : hx0 - 3, 0, w - 1);
  let lightOut = 0;
  for (let y = hy0; y <= hy1; y++) {
    const oi = (y * w + outX) * 4;
    if (pixelMetrics(src[oi]!, src[oi + 1]!, src[oi + 2]!).lum > 0.80) lightOut++;
  }
  if (lightOut < (hy1 - hy0 + 1) * 0.7) return false;

  const yTopRaw = clamp(hy0 - 2, 0, h - 1), yBotRaw = clamp(hy1 + 2, 0, h - 1);
  let topRib = measureEdgeRibbon(src, w, yTopRaw, fromLeft), yTop = yTopRaw;
  for (let dy = 0; dy <= 14 && yTopRaw + dy < cy; dy++) {
    const probe = measureEdgeRibbon(src, w, yTopRaw + dy, fromLeft);
    if (probe && (!topRib || probe.width >= topRib.width)) { topRib = probe; yTop = yTopRaw + dy; }
  }
  let botRib = measureEdgeRibbon(src, w, yBotRaw, fromLeft), yBot = yBotRaw;
  for (let dy = 0; !botRib && dy <= 8 && yBotRaw - dy > cy; dy++) {
    const probe = measureEdgeRibbon(src, w, yBotRaw - dy, fromLeft);
    if (probe) { botRib = probe; yBot = yBotRaw - dy; }
  }
  if (!topRib || !botRib || Math.hypot(topRib.r - botRib.r, topRib.g - botRib.g, topRib.b - botRib.b) > 42) return false;

  const topPrev = measureEdgeRibbon(src, w, clamp(yTop - 4, 0, h - 1), fromLeft);
  const botNext = measureEdgeRibbon(src, w, clamp(yBot + 4, 0, h - 1), fromLeft);
  const rawSTop = topPrev ? (topRib.width - topPrev.width) / Math.max(1, yTop - clamp(yTop - 4, 0, h - 1)) : 0;
  const rawSBot = botNext ? (botNext.width - botRib.width) / Math.max(1, clamp(yBot + 4, 0, h - 1) - yBot) : 0;
  const span = Math.max(1, yBot - yTop);
  const delta = (botRib.width - topRib.width) / span;
  const clampPchip = (s: number) =>
    s * delta <= 0 ? 0 : Math.sign(s) * Math.min(Math.abs(s), 2.2 * Math.abs(delta));
  const sTop = clampPchip(rawSTop);
  const sBot = clampPchip(rawSBot);
  const isMonotonic = (sTop >= 0 && sBot >= 0) || (sTop <= 0 && sBot <= 0);
  const minRibW = Math.min(topRib.width, botRib.width);
  const maxRibW = Math.max(topRib.width, botRib.width);

  for (let y = hy0; y <= hy1; y++) {
    const t = clamp((y - yTop) / span, 0, 1), t2 = t * t, t3 = t2 * t;
    let ribW = y < yTop
      ? topRib.width
      : (2 * t3 - 3 * t2 + 1) * topRib.width + (t3 - 2 * t2 + t) * (sTop * span) +
        (-2 * t3 + 3 * t2) * botRib.width + (t3 - t2) * (sBot * span);
    if (y >= yTop && isMonotonic) ribW = clamp(ribW, minRibW, maxRibW);
    ribW = clamp(ribW, 0, w * 0.16);
    const bgIdx = (y * w + outX) * 4;
    for (let x = hx0; x <= hx1; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      if (frame === 'circle' && nx * nx + ny * ny > 1.35) continue;
      if (frame === 'arch-bottom' && ny > 0 && nx * nx + ny * ny > 1.35) continue;
      const inRib = fromLeft ? x < ribW : x > w - 1 - ribW;
      const di = (y * w + x) * 4;
      if (inRib) { dst[di] = topRib.r; dst[di + 1] = topRib.g; dst[di + 2] = topRib.b; }
      else { dst[di] = src[bgIdx]!; dst[di + 1] = src[bgIdx + 1]!; dst[di + 2] = src[bgIdx + 2]!; }
    }
  }
  return true;
}

/** Heals portrait interior cleanly while preserving curved edge ribbons and dark rail continuity. */
export function healPhotoInterior(
  rgba: Uint8ClampedArray, w: number, h: number,
  px0: number, py0: number, px1: number, py1: number,
  frame: DetectedPhotoSlot['frame'], outerPadPx = 0, innerInsetPx = 0,
): string | undefined {
  const src = new Uint8ClampedArray(rgba);
  const bx0 = px0 + innerInsetPx, by0 = py0 + innerInsetPx;
  const bx1 = Math.max(bx0 + 4, px1 - innerInsetPx), by1 = Math.max(by0 + 4, py1 - innerInsetPx);
  let rSum = 0, gSum = 0, bSum = 0, ringCount = 0;
  for (let y = Math.max(0, by0 - 2); y <= Math.min(h - 1, by1 + 2); y++) {
    for (let x = Math.max(0, bx0 - 2); x <= Math.min(w - 1, bx1 + 2); x++) {
      if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) continue;
      const i = (y * w + x) * 4;
      rSum += src[i]!; gSum += src[i + 1]!; bSum += src[i + 2]!; ringCount++;
    }
  }
  const borderHex = ringCount > 0 ? rgbToHex(rSum / ringCount, gSum / ringCount, bSum / ringCount) : undefined;
  const basePad = frame === 'square' || frame === 'rounded' ? Math.round(w * 0.02) : Math.round(w * 0.012);
  const pad = basePad + outerPadPx;
  const hx0 = clamp(px0 - pad, 0, w - 1), hx1 = clamp(px1 + pad, 0, w - 1);
  const hy0 = clamp(py0 - pad, 0, h - 1), hy1 = clamp(py1 + pad, 0, h - 1);
  const cx = (hx0 + hx1) / 2, cy = (hy0 + hy1) / 2;
  const rx = Math.max(1, (hx1 - hx0) / 2), ry = Math.max(1, (hy1 - hy0) / 2);

  if (tryHealCurvedRibbon(src, rgba, w, h, hx0, hy0, hx1, hy1, cx, cy, rx, ry, frame, true)) return borderHex;
  if (tryHealCurvedRibbon(src, rgba, w, h, hx0, hy0, hx1, hy1, cx, cy, rx, ry, frame, false)) return borderHex;

  const topY = clamp(hy0 - 2, 0, h - 1), botY = clamp(hy1 + 2, 0, h - 1);
  const botCenterIdx = (botY * w + Math.round(cx)) * 4;
  const railOrBannerCenter = pixelMetrics(src[botCenterIdx]!, src[botCenterIdx + 1]!, src[botCenterIdx + 2]!).lum < 0.78;
  const topFlushBanner = hy0 <= Math.round(h * 0.04) && railOrBannerCenter;
  const lx = clamp(hx0 - 3, 0, w - 1), rxEdge = clamp(hx1 + 4, 0, w - 1);
  let banR = src[botCenterIdx]!, banG = src[botCenterIdx + 1]!, banB = src[botCenterIdx + 2]!;
  if (topFlushBanner) {
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (let y = hy0; y <= hy1; y++) {
      const i = (y * w + lx) * 4, pm = pixelMetrics(src[i]!, src[i + 1]!, src[i + 2]!);
      if (pm.sat >= 0.22 && pm.lum >= 0.30 && pm.lum <= 0.75) { sr += src[i]!; sg += src[i + 1]!; sb += src[i + 2]!; cnt++; }
    }
    if (cnt > 0) { banR = Math.round(sr / cnt); banG = Math.round(sg / cnt); banB = Math.round(sb / cnt); }
  }

  for (let x = hx0; x <= hx1; x++) {
    const topIdx = (topY * w + x) * 4, botIdx = (botY * w + x) * 4;
    const sameColRail = !topFlushBanner && pxDist(src, topIdx, botIdx) <= 32;
    const topNonWhite = pixelMetrics(src[topIdx]!, src[topIdx + 1]!, src[topIdx + 2]!).lum < 0.78;
    for (let y = hy0; y <= hy1; y++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      if (frame === 'circle' && nx * nx + ny * ny > 1.2) continue;
      if (frame === 'arch-bottom' && ny > 0 && nx * nx + ny * ny > 1.2) continue;
      const di = (y * w + x) * 4;
      if (sameColRail) {
        const ty = (y - topY) / Math.max(1, botY - topY);
        rgba[di] = Math.round(src[topIdx]! * (1 - ty) + src[botIdx]! * ty);
        rgba[di + 1] = Math.round(src[topIdx + 1]! * (1 - ty) + src[botIdx + 1]! * ty);
        rgba[di + 2] = Math.round(src[topIdx + 2]! * (1 - ty) + src[botIdx + 2]! * ty);
      } else if (topFlushBanner) {
        rgba[di] = banR; rgba[di + 1] = banG; rgba[di + 2] = banB;
      } else {
        const li = (y * w + lx) * 4, ri = (y * w + rxEdge) * 4;
        const leftLum = pixelMetrics(src[li]!, src[li + 1]!, src[li + 2]!).lum;
        const rightLum = pixelMetrics(src[ri]!, src[ri + 1]!, src[ri + 2]!).lum;
        const pick = railOrBannerCenter
          ? (leftLum < 0.78 ? li : y < cy && topNonWhite ? topIdx : botIdx)
          : rightLum > 0.80 && leftLum < 0.72
            ? ri
            : (x - hx0 < (hx1 - hx0) * 0.5 ? li : ri);
        rgba[di] = src[pick]!; rgba[di + 1] = src[pick + 1]!; rgba[di + 2] = src[pick + 2]!;
      }
    }
  }
  return borderHex;
}
