import type { DetectedPhotoSlot } from '@/types';
import { pixelMetrics } from './crop';
import { VIEWBOX_H, VIEWBOX_W } from './resample';

export interface StructuralFidelityReport {
  overallScore: number;
  backdropScore: number;
  paletteScore: number;
  layoutScore: number;
  mismatchNotes: string[];
}

const clampScore = (v: number): number => Math.max(0, Math.min(100, Math.round(v)));

function boxBlur3x3(rgba: Uint8ClampedArray, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
          const i = (ny * w + nx) * 4;
          r += rgba[i]!; g += rgba[i + 1]!; b += rgba[i + 2]!; n++;
        }
      }
      const o = (y * w + x) * 3;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n;
    }
  }
  return out;
}

function buildMask(w: number, h: number, photoSlot?: DetectedPhotoSlot): Uint8Array {
  const mask = new Uint8Array(w * h).fill(1);
  if (!photoSlot) return mask;
  const x0 = Math.max(0, Math.floor((photoSlot.x / VIEWBOX_W) * w));
  const y0 = Math.max(0, Math.floor((photoSlot.y / VIEWBOX_H) * h));
  const x1 = Math.min(w - 1, Math.ceil(((photoSlot.x + photoSlot.w) / VIEWBOX_W) * w));
  const y1 = Math.min(h - 1, Math.ceil(((photoSlot.y + photoSlot.h) / VIEWBOX_H) * h));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) mask[y * w + x] = 0;
  return mask;
}

function profileSimilarity(a: Float64Array, b: Float64Array): number {
  const n = a.length;
  if (n === 0) return 1;
  let sumA = 0, sumB = 0, mae = 0, num = 0, denA = 0, denB = 0;
  for (let i = 0; i < n; i++) { sumA += a[i]!; sumB += b[i]!; mae += Math.abs(a[i]! - b[i]!); }
  const meanA = sumA / n, meanB = sumB / n;
  for (let i = 0; i < n; i++) {
    const da = a[i]! - meanA, db = b[i]! - meanB;
    num += da * db; denA += da * da; denB += db * db;
  }
  const maeSim = Math.max(0, 1 - mae / n);
  return denA < 1e-6 || denB < 1e-6 ? maeSim : 0.65 * Math.max(0, num / Math.sqrt(denA * denB)) + 0.35 * maeSim;
}

function scoreColorAndBackdrop(refB: Float32Array, renB: Float32Array, mask: Uint8Array, totalPx: number) {
  const refHist = new Float64Array(64), renHist = new Float64Array(64);
  let count = 0, distSum = 0, refSatN = 0, renSatN = 0;
  let refSr = 0, refSg = 0, refSb = 0, renSr = 0, renSg = 0, renSb = 0;
  for (let p = 0; p < totalPx; p++) {
    if (!mask[p]) continue;
    const o = p * 3;
    const r1 = refB[o]!, g1 = refB[o + 1]!, b1 = refB[o + 2]!;
    const r2 = renB[o]!, g2 = renB[o + 1]!, b2 = renB[o + 2]!;
    const pm1 = pixelMetrics(r1, g1, b1), pm2 = pixelMetrics(r2, g2, b2);
    distSum += 0.65 * (Math.hypot(r1 - r2, g1 - g2, b1 - b2) / 441.67) + 0.35 * Math.abs(pm1.lum - pm2.lum);
    refHist[(Math.min(3, r1 >> 6) << 4) | (Math.min(3, g1 >> 6) << 2) | Math.min(3, b1 >> 6)]! += 1;
    renHist[(Math.min(3, r2 >> 6) << 4) | (Math.min(3, g2 >> 6) << 2) | Math.min(3, b2 >> 6)]! += 1;
    if (pm1.sat >= 0.18) { refSatN++; refSr += r1; refSg += g1; refSb += b1; }
    if (pm2.sat >= 0.18) { renSatN++; renSr += r2; renSg += g2; renSb += b2; }
    count++;
  }
  if (count === 0) return { backdropScore: 100, paletteScore: 100 };
  let overlap = 0;
  for (let i = 0; i < 64; i++) overlap += Math.min(refHist[i]! / count, renHist[i]! / count);
  const satCovSim = Math.max(0, 1 - Math.abs(refSatN / count - renSatN / count) * 2.5);
  let satHueSim = 1;
  if (refSatN > count * 0.01 && renSatN > count * 0.01) {
    const hd = Math.hypot(refSr / refSatN - renSr / renSatN, refSg / refSatN - renSg / renSatN, refSb / refSatN - renSb / renSatN) / 441.67;
    satHueSim = Math.max(0, 1 - hd * 1.4);
  }
  return {
    backdropScore: clampScore((1 - (distSum / count) * 2.1) * 100),
    paletteScore: clampScore((overlap * 0.6 + satCovSim * 0.2 + satHueSim * 0.2) * 100),
  };
}

function collectLayoutAndNotes(
  refB: Float32Array, renB: Float32Array, mask: Uint8Array, w: number, h: number, backdropScore: number,
) {
  const refRows = new Float64Array(h), renRows = new Float64Array(h);
  const refCols = new Float64Array(w), renCols = new Float64Array(w);
  const rowN = new Int32Array(h), colN = new Int32Array(w);
  const yBody0 = Math.floor(h * 0.25), yBody1 = Math.floor(h * 0.85), yTop1 = Math.floor(h * 0.2);
  let refSideCols = 0, renSideCols = 0, refInk = 0, renInk = 0, bodyN = 0;
  let topN = 0, tr1 = 0, tg1 = 0, tb1 = 0, tr2 = 0, tg2 = 0, tb2 = 0;

  for (let x = 0; x < w; x++) {
    let rd = 0, nd = 0, cn = 0;
    for (let y = 0; y < h; y++) {
      const p = y * w + x;
      if (!mask[p]) continue;
      const o = p * 3;
      const r1 = refB[o]!, g1 = refB[o + 1]!, b1 = refB[o + 2]!;
      const r2 = renB[o]!, g2 = renB[o + 1]!, b2 = renB[o + 2]!;
      const pm1 = pixelMetrics(r1, g1, b1), pm2 = pixelMetrics(r2, g2, b2);
      const s1 = pm1.lum < 0.9 || pm1.sat >= 0.12, s2 = pm2.lum < 0.9 || pm2.sat >= 0.12;
      if (s1) { refRows[y]! += 1; refCols[x]! += 1; }
      if (s2) { renRows[y]! += 1; renCols[x]! += 1; }
      rowN[y]! += 1; colN[x]! += 1;
      if (y >= yBody0 && y < yBody1) { if (s1) { rd++; refInk++; } if (s2) { nd++; renInk++; } cn++; bodyN++; }
      if (y < yTop1) { tr1 += r1; tg1 += g1; tb1 += b1; tr2 += r2; tg2 += g2; tb2 += b2; topN++; }
    }
    if (cn > 0 && rd / cn >= 0.45) refSideCols++;
    if (cn > 0 && nd / cn >= 0.45) renSideCols++;
  }
  for (let y = 0; y < h; y++) if (rowN[y]! > 0) { refRows[y]! /= rowN[y]!; renRows[y]! /= rowN[y]!; }
  for (let x = 0; x < w; x++) if (colN[x]! > 0) { refCols[x]! /= colN[x]!; renCols[x]! /= colN[x]!; }

  const notes: string[] = [];
  const colDiff = Math.abs(refSideCols - renSideCols) / Math.max(1, w);
  if (colDiff >= 0.04) notes.push(`sidebar column width differs by ~${Math.round(colDiff * 100)}%`);
  if (topN > 0 && Math.hypot((tr1 - tr2) / topN, (tg1 - tg2) / topN, (tb1 - tb2) / topN) > 30) {
    notes.push('top header or banner color tone shifted from reference');
  }
  if (bodyN > 0 && Math.abs(refInk - renInk) / bodyN >= 0.07) {
    notes.push(`overall chrome density is ${renInk > refInk ? 'heavier' : 'lighter'} than reference`);
  }
  if (backdropScore < 82 && notes.length === 0) notes.push('backdrop surface or accent hue differs from reference');

  const layoutScore = clampScore(((profileSimilarity(refRows, renRows) + profileSimilarity(refCols, renCols)) * 0.5) * 100);
  return { layoutScore, mismatchNotes: notes.slice(0, 4) };
}

/** Scores structural chrome fidelity after 3x3 box blur while masking out the portrait interior. */
export function scoreStructuralChrome(
  refRgba: Uint8ClampedArray, renRgba: Uint8ClampedArray, w: number, h: number, photoSlot?: DetectedPhotoSlot,
): StructuralFidelityReport {
  const refB = boxBlur3x3(refRgba, w, h), renB = boxBlur3x3(renRgba, w, h);
  const mask = buildMask(w, h, photoSlot);
  const { backdropScore, paletteScore } = scoreColorAndBackdrop(refB, renB, mask, w * h);
  const { layoutScore, mismatchNotes } = collectLayoutAndNotes(refB, renB, mask, w, h, backdropScore);
  const overallScore = clampScore(backdropScore * 0.4 + paletteScore * 0.3 + layoutScore * 0.3);
  return { overallScore, backdropScore, paletteScore, layoutScore, mismatchNotes };
}
