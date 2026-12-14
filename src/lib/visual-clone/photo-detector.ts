import type { DetectedPhotoSlot } from '@/types';
import { pixelMetrics, rgbToHex } from './crop';
import { detectPhotoHalo } from './photo-halo';
import { measurePortraitRing, scrubResidualRing } from './photo-erase';
import { healPhotoInterior } from './photo-heal';
import { VIEWBOX_H, VIEWBOX_W } from './resample';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

interface HalfProbeResult { score: number; x0: number; y0: number; x1: number; y1: number; }

function rgbDist(d: Uint8ClampedArray, a: number, b: number): number {
  return (Math.abs(d[a]! - d[b]!) + Math.abs(d[a + 1]! - d[b + 1]!) + Math.abs(d[a + 2]! - d[b + 2]!)) / 3;
}

function probeWindow(rgba: Uint8ClampedArray, w: number, x0: number, y0: number, win: number): number {
  let skin = 0, smooth = 0, flatPaper = 0, total = 0;
  const bins = new Set<number>(), rgbBins = new Map<number, number>();
  for (let y = y0; y < y0 + win; y++) for (let x = x0; x < x0 + win; x++) {
    const i = (y * w + x) * 4, r = rgba[i]!, g = rgba[i + 1]!, b = rgba[i + 2]!;
    const { lum, sat } = pixelMetrics(r, g, b);
    bins.add(Math.floor(lum * 24));
    const rk = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    rgbBins.set(rk, (rgbBins.get(rk) ?? 0) + 1);
    if (lum >= 0.94 && sat < 0.06) flatPaper++;
    if (r > g + 6 && g > b + 2 && sat >= 0.12 && sat <= 0.68 && lum >= 0.22 && lum <= 0.90) skin++;
    if (x + 1 < x0 + win && y + 1 < y0 + win) {
      const d = (rgbDist(rgba, i, i + 4) + rgbDist(rgba, i, i + w * 4)) * 0.5;
      if (d >= 1.5 && d <= 34 && lum > 0.06 && lum < 0.95) smooth++;
    }
    total++;
  }
  const minBins = skin / total >= 0.45 ? 3 : 9;
  if (total === 0 || bins.size < minBins || flatPaper / total > 0.72) return 0;
  const skinR = skin / total, smoothR = smooth / total;
  if (skinR < 0.05 && smoothR < 0.20) return 0;
  const domR = Math.max(0, ...rgbBins.values()) / total;
  const textureBonus = domR <= 0.48 && smoothR >= 0.18 ? 1.5 : domR > 0.54 && smoothR < 0.16 ? -1.2 : 0;
  return skinR * 3.0 + (bins.size / 24) * 1.4 + smoothR * 1.8 + textureBonus;
}

function probeHalf(rgba: Uint8ClampedArray, w: number, h: number, minRx: number, maxRx: number): HalfProbeResult | null {
  const win = clamp(Math.round(w * 0.15), 28, 56), step = Math.max(3, Math.round(w * 0.013));
  const startX = clamp(Math.floor(w * minRx), 2, w - win - 2), endX = clamp(Math.floor(w * maxRx) - win, startX, w - win - 2);
  const endY = clamp(Math.floor(h * 0.30) - win, 2, h - win - 2);
  let best: HalfProbeResult | null = null;
  for (let y = 2; y <= endY; y += step) for (let x = startX; x <= endX; x += step) {
    const score = probeWindow(rgba, w, x, y, win) - (y / h) * 2.2;
    if (score > (best?.score ?? 1.0)) best = { score, x0: x, y0: y, x1: x + win, y1: y + win };
  }
  return best;
}

function expandFrameBox(data: Uint8ClampedArray, w: number, h: number, seed: HalfProbeResult) {
  const cx = Math.round((seed.x0 + seed.x1) / 2), cy = Math.round((seed.y0 + seed.y1) / 2);
  const ring = new Map<string, { r: number; g: number; b: number; count: number }>();
  const ox0 = clamp(cx - Math.round(w * 0.17), 2, w - 3), ox1 = clamp(cx + Math.round(w * 0.17), 2, w - 3);
  const oy0 = clamp(cy - Math.round(h * 0.14), 1, h - 3), oy1 = clamp(cy + Math.round(h * 0.23), 2, h - 3);
  const dirPts = [[ox0, cy], [ox1, cy], [cx, oy0], [cx, oy1]] as const;
  const dirCols = dirPts.map(([rx, ry]) => {
    const i = (ry * w + rx) * 4, r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const e = ring.get(key);
    if (e) { e.r += r; e.g += g; e.b += b; e.count++; } else ring.set(key, { r, g, b, count: 1 });
    return [r, g, b] as const;
  });
  const bg = [...ring.values()].sort((a, b) => b.count - a.count)[0];
  const bgR = bg ? bg.r / bg.count : 255, bgG = bg ? bg.g / bg.count : 255, bgB = bg ? bg.b / bg.count : 255;
  const isOuter = (x: number, y: number, dirIdx: number) => {
    const i = (y * w + x) * 4, [dr, dg, db] = dirCols[dirIdx]!;
    return Math.hypot(data[i]! - bgR, data[i + 1]! - bgG, data[i + 2]! - bgB) < 24 ||
      Math.hypot(data[i]! - dr, data[i + 1]! - dg, data[i + 2]! - db) < 24;
  };
  const padX = Math.max(3, Math.round(w * 0.014)), padTop = Math.max(3, Math.round(h * 0.01)), padBot = Math.max(8, Math.round(h * 0.025));
  let px0 = Math.max(2, seed.x0 - padX), px1 = Math.min(w - 3, seed.x1 + padX);
  let py0 = Math.max(1, seed.y0 - padTop), py1 = Math.min(Math.floor(h * 0.38), seed.y1 + padBot);
  while (px0 > 4 && px1 - px0 < w * 0.34 && !(isOuter(px0, cy, 0) && isOuter(px0 - 1, cy, 0))) px0--;
  while (px1 < w - 5 && px1 - px0 < w * 0.34 && !(isOuter(px1, cy, 1) && isOuter(px1 + 1, cy, 1))) px1++;
  const maxH = Math.min(Math.round(h * 0.33), Math.round((px1 - px0) * 1.15));
  while (py0 > 1 && py1 - py0 < maxH && !(isOuter(cx, py0, 2) && isOuter(cx, py0 - 1, 2))) py0--;
  while (py1 < Math.floor(h * 0.38) && py1 - py0 < maxH && !(isOuter(cx, py1, 3) && isOuter(cx, py1 + 1, 3))) py1++;
  if (py1 - py0 > maxH) py1 = py0 + maxH;
  return { px0, py0, px1, py1 };
}

function cornerMatchesBg(data: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, ox: number, oy: number): boolean {
  const oi = (oy * w + ox) * 4, or = data[oi]!, og = data[oi + 1]!, ob = data[oi + 2]!;
  let match = 0, tot = 0, minL = 1, maxL = 0;
  for (let y = clamp(cy - 1, 0, h - 1); y <= clamp(cy + 1, 0, h - 1); y++) for (let x = clamp(cx - 1, 0, w - 1); x <= clamp(cx + 1, 0, w - 1); x++) {
    const i = (y * w + x) * 4;
    if (Math.hypot(data[i]! - or, data[i + 1]! - og, data[i + 2]! - ob) <= 42) match++;
    const { lum } = pixelMetrics(data[i]!, data[i + 1]!, data[i + 2]!);
    if (lum < minL) minL = lum; if (lum > maxL) maxL = lum;
    tot++;
  }
  return tot > 0 && match / tot >= 0.65 && maxL - minL < 0.22;
}

function isCircularRim(rgba: Uint8ClampedArray, w: number, h: number, px0: number, py0: number, px1: number, py1: number, hasEmptyCorner: boolean): boolean {
  const bw = px1 - px0, bh = py1 - py0;
  if (Math.abs(bw - bh) > Math.max(bw, bh) * 0.22) return false;
  const cx = (px0 + px1) / 2, rad = Math.min(bw, bh) / 2;
  const cys = bh > bw + 3 ? [(py0 + py1) / 2, py0 + bw / 2] : [(py0 + py1) / 2];
  for (const cy of cys) for (const m of [0.94, 0.99, 1.04]) {
    const bins = new Map<number, { r: number; g: number; b: number; n: number }>(), pts: Array<[number, number, number]> = [];
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI * 2) / 24, sx = clamp(Math.round(cx + rad * m * Math.cos(a)), 0, w - 1), sy = clamp(Math.round(cy + rad * m * Math.sin(a)), 0, h - 1);
      const i = (sy * w + sx) * 4, r = rgba[i]!, g = rgba[i + 1]!, b = rgba[i + 2]!, key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
      pts.push([r, g, b]);
      const e = bins.get(key);
      if (e) { e.r += r; e.g += g; e.b += b; e.n++; } else bins.set(key, { r, g, b, n: 1 });
    }
    const top = [...bins.values()].sort((a, b) => b.n - a.n)[0];
    if (!top) continue;
    const mr = top.r / top.n, mg = top.g / top.n, mb = top.b / top.n;
    const ci = (clamp(Math.round(cy), 0, h - 1) * w + clamp(Math.round(cx), 0, w - 1)) * 4;
    const diffCenter = Math.hypot(rgba[ci]! - mr, rgba[ci + 1]! - mg, rgba[ci + 2]! - mb) >= 28;
    if ((hasEmptyCorner || diffCenter) && pts.filter(([r, g, b]) => Math.hypot(r - mr, g - mg, b - mb) <= 38).length >= 14) return true;
  }
  return false;
}

function sampleBorderHex(rgba: Uint8ClampedArray, w: number, h: number, px0: number, py0: number, px1: number, py1: number, inset: number) {
  const bx0 = px0 + inset, by0 = py0 + inset, bx1 = Math.max(bx0 + 4, px1 - inset), by1 = Math.max(by0 + 4, py1 - inset);
  let rS = 0, gS = 0, bS = 0, cnt = 0;
  for (let y = Math.max(0, by0 - 2); y <= Math.min(h - 1, by1 + 2); y++) for (let x = Math.max(0, bx0 - 2); x <= Math.min(w - 1, bx1 + 2); x++) {
    if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) continue;
    const i = (y * w + x) * 4; rS += rgba[i]!; gS += rgba[i + 1]!; bS += rgba[i + 2]!; cnt++;
  }
  return cnt > 0 ? rgbToHex(rS / cnt, gS / cnt, bS / cnt) : undefined;
}

function classifyPortraitFrame(
  rgba: Uint8ClampedArray, w: number, h: number, px0: number, py0: number, px1: number, py1: number,
): DetectedPhotoSlot['frame'] {
  const bw = px1 - px0, bh = py1 - py0;
  const dxOut = Math.max(2, Math.round(w * 0.008)), dyOut = Math.max(2, Math.round(h * 0.006));
  const oxL = clamp(px0 - dxOut, 0, w - 1), oxR = clamp(px1 + dxOut, 0, w - 1), oyT = clamp(py0 - dyOut, 0, h - 1), oyB = clamp(py1 + dyOut, 0, h - 1);
  const xL = Math.floor(px0 + bw * 0.04), xR = Math.floor(px0 + bw * 0.96), yT = Math.floor(py0 + bh * 0.04), yB = Math.floor(py0 + bh * 0.96);
  const tl = cornerMatchesBg(rgba, w, h, xL, yT, oxL, yT) || cornerMatchesBg(rgba, w, h, xL, yT, xL, oyT);
  const tr = cornerMatchesBg(rgba, w, h, xR, yT, oxR, yT) || cornerMatchesBg(rgba, w, h, xR, yT, xR, oyT);
  const bl = cornerMatchesBg(rgba, w, h, xL, yB, oxL, yB) || cornerMatchesBg(rgba, w, h, xL, yB, xL, oyB);
  const br = cornerMatchesBg(rgba, w, h, xR, yB, oxR, yB) || cornerMatchesBg(rgba, w, h, xR, yB, xR, oyB);
  const emptyCount = (tl ? 1 : 0) + (tr ? 1 : 0) + (bl ? 1 : 0) + (br ? 1 : 0);
  const flushTop = py0 <= Math.round(h * 0.065);
  const lumAt = (x: number, y: number) => { const i = (clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)) * 4; return pixelMetrics(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!).lum; };
  const midX = Math.round((px0 + px1) / 2), dxSuit = Math.max(6, Math.round(bw * 0.14)), cOff = Math.max(2, Math.round(bw * 0.04));
  let minBodyLum = 1;
  for (let yS = py1 - Math.round(bh * 0.18); yS <= py1 - Math.round(bh * 0.03); yS += 2) minBodyLum = Math.min(minBodyLum, lumAt(midX - dxSuit, yS), lumAt(midX, yS), lumAt(midX + dxSuit, yS));
  const cL = lumAt(px0 + cOff, py1 - cOff), cR = lumAt(px1 - cOff, py1 - cOff);
  if (flushTop && !(tl && tr) && (bl || br) && minBodyLum < 0.62 && cL > 0.72 && cR > 0.72) return 'arch-bottom';
  const circ = (emptyCount >= 3 && (tl || tr) && (bl || br)) || isCircularRim(rgba, w, h, px0, py0, px1, py1, emptyCount >= 1);
  if (!flushTop && circ) return 'circle';
  if (flushTop) return circ ? 'circle' : 'square';
  return 'rounded';
}

/** Locates top-left or top-right portrait via peak tonal-gradient windowing, detects halo, and heals interior cleanly. */
export function detectAndMaskPhotoSlot(rgba: Uint8ClampedArray, w: number, h: number): { cleanRgba: Uint8ClampedArray; photoSlot?: DetectedPhotoSlot } {
  const cleanRgba = new Uint8ClampedArray(rgba);
  const left = probeHalf(rgba, w, h, 0.03, 0.44), right = probeHalf(rgba, w, h, 0.56, 0.97);
  const best = !left ? right : !right ? left : left.score >= right.score ? left : right;
  if (!best) return { cleanRgba };
  const { px0, py0, px1, py1 } = expandFrameBox(rgba, w, h, best);
  if (px1 - px0 < w * 0.12 || py1 - py0 < h * 0.08) return { cleanRgba };
  const frame = classifyPortraitFrame(rgba, w, h, px0, py0, px1, py1);
  const halo = detectPhotoHalo(cleanRgba, w, h, px0, py0, px1, py1, frame);
  let borderHex: string | undefined;
  if (frame === 'circle') {
    const bw = px1 - px0, bh = py1 - py0, r = Math.max(16, Math.min(bw, bh) / 2 - halo.innerInsetPx);
    const ring = measurePortraitRing(cleanRgba, w, h, (px0 + px1) / 2, bh > bw + 3 ? py0 + bw / 2 : (py0 + py1) / 2, r);
    const xProbe = clamp(Math.round(ring.cx < w / 2 ? ring.cx + ring.outerRadius + 3 : ring.cx - ring.outerRadius - 3), 0, w - 1);
    const lightHits = [-0.4, -0.2, 0, 0.2, 0.4].filter((dy) => {
      const pi = (clamp(Math.round(ring.cy + dy * r), 0, h - 1) * w + xProbe) * 4;
      return pixelMetrics(cleanRgba[pi]!, cleanRgba[pi + 1]!, cleanRgba[pi + 2]!).lum > 0.78;
    }).length;
    if (lightHits < 3 && ring.bandColors.length > 0) {
      borderHex = sampleBorderHex(cleanRgba, w, h, px0, py0, px1, py1, halo.innerInsetPx);
      scrubResidualRing(cleanRgba, w, h, ring.cx, ring.cy, ring, true);
    } else {
      const nonWhite = ring.bandColors.filter((c) => { const pm = pixelMetrics(c[0], c[1], c[2]); return pm.lum < 0.90 || pm.sat >= 0.08; });
      const outerPad = nonWhite.length > 0 ? Math.max(halo.outerPadPx, Math.min(10, Math.ceil(ring.outerRadius - r) + 2)) : halo.outerPadPx;
      borderHex = healPhotoInterior(cleanRgba, w, h, px0, py0, px1, py1, frame, outerPad, halo.innerInsetPx);
      if (nonWhite.length > 0) scrubResidualRing(cleanRgba, w, h, ring.cx, ring.cy, { ...ring, bandColors: nonWhite });
    }
  } else borderHex = healPhotoInterior(cleanRgba, w, h, px0, py0, px1, py1, frame, halo.outerPadPx, halo.innerInsetPx);
  const sx0 = px0 + halo.innerInsetPx, sy0 = py0 + halo.innerInsetPx;
  const sx1 = Math.max(sx0 + 16, px1 - halo.innerInsetPx), sy1 = Math.max(sy0 + 16, py1 - halo.innerInsetPx);
  const sw = sx1 - sx0, sh = sy1 - sy0, scaleX = VIEWBOX_W / w, scaleY = VIEWBOX_H / h, side = Math.round(Math.max(sw * scaleX, sh * scaleY));
  return {
    cleanRgba,
    photoSlot: {
      x: clamp(Math.round(sx0 * scaleX), 0, VIEWBOX_W - 60), y: clamp(Math.round(sy0 * scaleY), 0, VIEWBOX_H - 60),
      w: clamp(frame === 'circle' ? side : Math.round(sw * scaleX), 60, 440), h: clamp(frame === 'circle' ? side : Math.round(sh * scaleY), 60, 440),
      frame, borderHex, borderWidthPx: 3, ...(halo.haloHex ? { haloHex: halo.haloHex } : {}), haloWidthPx: halo.haloWidthPx, ringStyle: halo.ringStyle,
    },
  };
}
