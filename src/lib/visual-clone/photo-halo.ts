import type { DetectedPhotoSlot } from '@/types';
import { pixelMetrics, rgbToHex } from './crop';
import { VIEWBOX_W } from './resample';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface HaloDetectionResult {
  ringStyle: 'none' | 'halo' | 'shadow';
  haloHex?: string;
  haloWidthPx: number;
  innerInsetPx: number;
  outerPadPx: number;
}

interface RingBand {
  rMin: number; rMax: number; rSum: number; gSum: number; bSum: number; count: number; sat: number;
}

function scanRingsAtCenter(
  rgba: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, radius: number,
): RingBand[] {
  const rStart = Math.max(4, Math.round(radius * 0.90));
  const rEnd = Math.round(radius * 1.28);
  const outerStep = Math.max(4, Math.round(w * 0.015));
  const rays = 24;
  const bands: RingBand[] = [];
  for (let r = rStart; r <= rEnd; r++) {
    const samples: Array<[number, number, number]> = [];
    for (let k = 0; k < rays; k++) {
      const ang = (k * Math.PI * 2) / rays;
      const sx = clamp(Math.round(cx + r * Math.cos(ang)), 0, w - 1);
      const sy = clamp(Math.round(cy + r * Math.sin(ang)), 0, h - 1);
      const idx = (sy * w + sx) * 4;
      samples.push([rgba[idx]!, rgba[idx + 1]!, rgba[idx + 2]!]);
    }
    const buckets = new Map<number, { r: number; g: number; b: number; n: number }>();
    for (const [sr, sg, sb] of samples) {
      const key = ((sr >> 5) << 6) | ((sg >> 5) << 3) | (sb >> 5);
      const e = buckets.get(key);
      if (e) { e.r += sr; e.g += sg; e.b += sb; e.n++; } else buckets.set(key, { r: sr, g: sg, b: sb, n: 1 });
    }
    const top = [...buckets.values()].sort((a, b) => b.n - a.n)[0];
    if (!top) continue;
    const mr = top.r / top.n, mg = top.g / top.n, mb = top.b / top.n;
    let agree = 0, sR = 0, sG = 0, sB = 0;
    for (const [sr, sg, sb] of samples) {
      if (Math.hypot(sr - mr, sg - mg, sb - mb) <= 28) { agree++; sR += sr; sG += sg; sB += sb; }
    }
    if (agree < 14) continue;
    const hr = sR / agree, hg = sG / agree, hb = sB / agree;
    if (Math.hypot(hr - 255, hg - 255, hb - 255) < 12) continue;
    let diffOuter = 0;
    for (let k = 0; k < rays; k++) {
      const ang = (k * Math.PI * 2) / rays;
      const ox = clamp(Math.round(cx + (r + outerStep) * Math.cos(ang)), 0, w - 1);
      const oy = clamp(Math.round(cy + (r + outerStep) * Math.sin(ang)), 0, h - 1);
      const oi = (oy * w + ox) * 4;
      if (Math.hypot(rgba[oi]! - hr, rgba[oi + 1]! - hg, rgba[oi + 2]! - hb) >= 12) diffOuter++;
    }
    if (diffOuter < 10) continue;
    const match = bands.find((b) => r - b.rMax <= 2 && Math.hypot(hr - b.rSum / b.count, hg - b.gSum / b.count, hb - b.bSum / b.count) <= 34);
    if (match) {
      match.rMax = r; match.rSum += hr; match.gSum += hg; match.bSum += hb; match.count++;
      match.sat = pixelMetrics(match.rSum / match.count, match.gSum / match.count, match.bSum / match.count).sat;
    } else {
      bands.push({ rMin: r, rMax: r, rSum: hr, gSum: hg, bSum: hb, count: 1, sat: pixelMetrics(hr, hg, hb).sat });
    }
  }
  return bands.filter((b) => b.count >= 2 && !(b.rMax >= rEnd - 1 && b.count >= 8));
}

function ringFadesBrighterOutward(
  rgba: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, rMin: number, rMax: number,
): boolean {
  const rays = 24;
  const lums: number[] = [];
  for (let r = rMin; r <= rMax + 2; r++) {
    let sum = 0;
    for (let k = 0; k < rays; k++) {
      const ang = (k * Math.PI * 2) / rays;
      const sx = clamp(Math.round(cx + r * Math.cos(ang)), 0, w - 1);
      const sy = clamp(Math.round(cy + r * Math.sin(ang)), 0, h - 1);
      const i = (sy * w + sx) * 4;
      sum += pixelMetrics(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!).lum;
    }
    lums.push(sum / rays);
  }
  if (lums.length < 2) return false;
  for (let i = 1; i < lums.length; i++) {
    if (lums[i]! < lums[i - 1]! - 0.02) return false;
  }
  return lums[lums.length - 1]! >= lums[0]! + 0.04 && lums[lums.length - 1]! >= 0.72;
}

/** Detects circular accent halo rings vs soft drop-shadow rings surrounding a portrait frame. */
export function detectPhotoHalo(
  rgba: Uint8ClampedArray, w: number, h: number,
  px0: number, py0: number, px1: number, py1: number, frame: DetectedPhotoSlot['frame'],
): HaloDetectionResult {
  if (frame !== 'circle') return { ringStyle: 'none', haloWidthPx: 0, innerInsetPx: 0, outerPadPx: 0 };
  const bw = px1 - px0, bh = py1 - py0;
  const cx0 = (px0 + px1) / 2, cy0 = bh > bw + 3 ? py0 + bw / 2 : (py0 + py1) / 2;
  const radius = Math.min(bw, bh) / 2;

  let best: RingBand | undefined;
  let bestCx = cx0, bestCy = cy0, bestScore = -1;
  const scale = w / 320;
  const offs = [-5, -2, 0, 2, 5].map((v) => Math.round(v * scale));
  for (const dy of offs) {
    for (const dx of offs) {
      const valid = scanRingsAtCenter(rgba, w, h, cx0 + dx, cy0 + dy, radius);
      for (const b of valid) {
        const pm = pixelMetrics(b.rSum / b.count, b.gSum / b.count, b.bSum / b.count);
        const isVivid = pm.chroma >= 0.22 && pm.lum >= 0.22;
        const isDarkBg = pm.lum < 0.24 && pm.chroma < 0.22;
        const outerBonus = b.rMin >= radius * 0.94 ? 20 : 0;
        const score = (isVivid ? 200 : isDarkBg ? 0 : 40) + outerBonus + b.count;
        if (score > bestScore) { bestScore = score; best = b; bestCx = cx0 + dx; bestCy = cy0 + dy; }
      }
    }
  }
  if (!best) return { ringStyle: 'none', haloWidthPx: 0, innerInsetPx: 0, outerPadPx: 0 };
  const pm = pixelMetrics(best.rSum / best.count, best.gSum / best.count, best.bSum / best.count);
  const ringPx = Math.min(6, best.rMax - best.rMin + 1);
  const innerInsetPx = best.rMin < radius - 1.5 ? Math.min(ringPx, Math.round(radius - best.rMin)) : 0;
  const outerPadPx = Math.min(6, best.rMax > radius ? Math.ceil(best.rMax - radius) + 1 : 0);
  const isLowChromaShadow =
    pm.chroma < 0.14 &&
    (pm.lum >= 0.62 || ringFadesBrighterOutward(rgba, w, h, bestCx, bestCy, best.rMin, best.rMax));
  if (isLowChromaShadow) {
    return { ringStyle: 'shadow', haloWidthPx: 0, innerInsetPx, outerPadPx };
  }
  const haloHex = rgbToHex(best.rSum / best.count, best.gSum / best.count, best.bSum / best.count);
  const haloWidthPx = clamp(Math.round(ringPx * (VIEWBOX_W / w)), 3, 24);
  return { ringStyle: 'halo', haloHex, haloWidthPx, innerInsetPx, outerPadPx };
}
