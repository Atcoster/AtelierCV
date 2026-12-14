import type { CVDesignConfig } from '@/types';
import { ensureReadableColor, relativeLuminance } from '@/lib/ai/template-gen/sanitize';
import type { StructuralFidelityReport } from './structural-fidelity';

type Rgb = [number, number, number];

function rgbToHex([r, g, b]: Rgb): string {
  return `#${[r, g, b]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

function hexToRgb(hex: string): Rgb | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  return [
    parseInt(m[1]!.slice(0, 2), 16),
    parseInt(m[1]!.slice(2, 4), 16),
    parseInt(m[1]!.slice(4, 6), 16),
  ];
}

function colorDist(a: Rgb, b: Rgb): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function sampleMedianRegionRgb(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  x0Frac: number,
  y0Frac: number,
  x1Frac: number,
  y1Frac: number,
): Rgb {
  const x0 = Math.max(0, Math.floor(w * x0Frac));
  const y0 = Math.max(0, Math.floor(h * y0Frac));
  const x1 = Math.min(w - 1, Math.ceil(w * x1Frac));
  const y1 = Math.min(h - 1, Math.ceil(h * y1Frac));

  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let y = y0; y <= y1; y += 2) {
    for (let x = x0; x <= x1; x += 2) {
      const i = (y * w + x) * 4;
      rs.push(rgba[i]!);
      gs.push(rgba[i + 1]!);
      bs.push(rgba[i + 2]!);
    }
  }
  if (rs.length === 0) return [255, 255, 255];
  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const mid = Math.floor(rs.length / 2);
  return [rs[mid]!, gs[mid]!, bs[mid]!];
}

function extractDominantAccentRgb(rgba: Uint8ClampedArray, w: number, h: number): Rgb | null {
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
  for (let y = Math.floor(h * 0.04); y < Math.floor(h * 0.92); y += 2) {
    for (let x = Math.floor(w * 0.04); x < Math.floor(w * 0.96); x += 2) {
      const i = (y * w + x) * 4;
      const r = rgba[i]!;
      const g = rgba[i + 1]!;
      const b = rgba[i + 2]!;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max - min;
      if (sat < 42 || max < 40 || (r > 235 && g > 235 && b > 235)) continue;
      const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
      const prev = buckets.get(key) ?? { r: 0, g: 0, b: 0, count: 0 };
      prev.r += r;
      prev.g += g;
      prev.b += b;
      prev.count += 1;
      buckets.set(key, prev);
    }
  }
  let best: { r: number; g: number; b: number; count: number } | null = null;
  for (const entry of buckets.values()) {
    if (!best || entry.count > best.count) best = entry;
  }
  if (!best || best.count < 8) return null;
  return [best.r / best.count, best.g / best.count, best.b / best.count];
}

function detectVerticalSplitPct(rgba: Uint8ClampedArray, w: number, h: number): number | null {
  const minX = Math.floor(w * 0.24);
  const maxX = Math.floor(w * 0.44);
  let bestX = -1;
  let bestScore = 0;

  for (let x = minX; x <= maxX; x++) {
    let diffSum = 0;
    let samples = 0;
    for (let y = Math.floor(h * 0.22); y < Math.floor(h * 0.85); y += 2) {
      const iL = (y * w + Math.max(0, x - 2)) * 4;
      const iR = (y * w + Math.min(w - 1, x + 2)) * 4;
      diffSum +=
        Math.abs(rgba[iL]! - rgba[iR]!) +
        Math.abs(rgba[iL + 1]! - rgba[iR + 1]!) +
        Math.abs(rgba[iL + 2]! - rgba[iR + 2]!);
      samples++;
    }
    const avg = samples > 0 ? diffSum / samples : 0;
    if (avg > bestScore) {
      bestScore = avg;
      bestX = x;
    }
  }

  if (bestScore < 55 || bestX < 0) return null;
  return Math.max(26, Math.min(44, Math.round((bestX / w) * 100)));
}

/**
 * Pure-JS local visual calibrator requiring zero LLM keys.
 * Adjusts colors, zone fills, and split width directly from reference vs rendered pixel deltas.
 */
export function buildFreeCalibrationCandidate(
  baseDesign: CVDesignConfig,
  refRgba: Uint8ClampedArray,
  renderedRgba: Uint8ClampedArray,
  w: number,
  h: number,
  _baseline: StructuralFidelityReport,
): { candidate: CVDesignConfig; changed: boolean } {
  const next = structuredClone(baseDesign);
  let changed = false;

  const refMainRgb = sampleMedianRegionRgb(refRgba, w, h, 0.44, 0.42, 0.68, 0.66);
  const renMainRgb = sampleMedianRegionRgb(renderedRgba, w, h, 0.44, 0.42, 0.68, 0.66);
  if (colorDist(refMainRgb, renMainRgb) > 20) {
    const newBg = rgbToHex(refMainRgb);
    if (newBg !== next.colors.background) {
      next.colors.background = newBg;
      changed = true;
    }
  }

  if (next.layout.sidebarPosition === 'left' || next.layout.sidebarPosition === 'right') {
    const x0 = next.layout.sidebarPosition === 'left' ? 0.04 : 0.72;
    const x1 = next.layout.sidebarPosition === 'left' ? 0.24 : 0.96;
    const refSideRgb = sampleMedianRegionRgb(refRgba, w, h, x0, 0.28, x1, 0.78);
    const renSideRgb = sampleMedianRegionRgb(renderedRgba, w, h, x0, 0.28, x1, 0.78);
    if (colorDist(refSideRgb, renSideRgb) > 22) {
      const sideHex = rgbToHex(refSideRgb);
      if (relativeLuminance(sideHex) < 0.45 && sideHex !== next.colors.primary) {
        next.colors.primary = sideHex;
        if (next.universalClone) {
          next.universalClone = {
            ...next.universalClone,
            shapes: next.universalClone.shapes.map((s) =>
              s.role === 'primary' ? { ...s, extractedHex: sideHex } : s,
            ),
          };
        }
        changed = true;
      } else if (sideHex !== next.colors.surface) {
        next.colors.surface = sideHex;
        changed = true;
      }
    }

    if (next.layout.sidebarPosition === 'left') {
      const detectedPct = detectVerticalSplitPct(refRgba, w, h);
      const curPct = next.layout.columnWidth?.sidebarPercent ?? 34;
      if (detectedPct !== null && Math.abs(detectedPct - curPct) >= 3) {
        next.layout.columnWidth = { sidebarPercent: detectedPct, mainPercent: 100 - detectedPct };
        changed = true;
      }
    }
  }

  const refAccent = extractDominantAccentRgb(refRgba, w, h);
  const curAccent = hexToRgb(next.colors.accent);
  if (refAccent && (!curAccent || colorDist(refAccent, curAccent) > 26)) {
    next.colors.accent = rgbToHex(refAccent);
    changed = true;
  }

  const isDarkBg = relativeLuminance(next.colors.background) < 0.25;
  next.colors.headings = ensureReadableColor(
    next.colors.headings,
    next.colors.background,
    4.5,
    isDarkBg ? '#F8FAFC' : '#181613',
  );

  return { candidate: next, changed };
}
