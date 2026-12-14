import type { ContentColumnBox, TracedVectorShape, UniversalCloneSpec, UniversalHeaderBox } from '@/types';
import { pixelMetrics } from './crop';
import { parseHexRgb, rgbD, toPxX, toPxY } from './piece-pixel-probes';
import { VIEWBOX_W } from './resample';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lumAt = (rgba: Uint8ClampedArray, w: number, h: number, x: number, y: number) => {
  const i = (clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)) * 4;
  return pixelMetrics(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!).lum;
};
const isInk = (rgba: Uint8ClampedArray, i: number, isDarkBg: boolean) => {
  const { lum, sat } = pixelMetrics(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!);
  return isDarkBg ? lum > 0.56 || (sat >= 0.28 && lum > 0.35) : lum < 0.72 || sat >= 0.24;
};
function maxHorizRun(x0: number, x1: number, pred: (x: number) => boolean): [number, number] {
  let run = 0, best = 0, bestX0 = x0, cur = x0;
  for (let x = x0; x <= x1; x++) { if (pred(x)) { if (run === 0) cur = x; if (++run > best) { best = run; bestX0 = cur; } } else run = 0; }
  return [best, bestX0];
}

/** Classifies header candidate name treatment: two-tone accent, weight-contrast, or solid. */
export function detectHeaderNameStyle(rgba: Uint8ClampedArray, w: number, h: number, headerBox: UniversalHeaderBox, palette: UniversalCloneSpec['palette']): NonNullable<UniversalHeaderBox['nameStyle']> {
  const hx0 = toPxX(headerBox.x0, w), hx1 = toPxX(headerBox.x1, w), hy0 = toPxY(headerBox.y0, h), hy1 = toPxY(headerBox.y1, h);
  let ny0 = -1, ny1 = -1, nx0 = hx1, nx1 = hx0;
  for (let y = hy0, gap = 0; y <= Math.min(hy1, hy0 + Math.round((hy1 - hy0) * 0.72)); y++) {
    let rowInk = 0, rMin = hx1, rMax = hx0;
    for (let x = hx0; x <= hx1; x++) if (isInk(rgba, (y * w + x) * 4, headerBox.isDark)) { rowInk++; rMin = Math.min(rMin, x); rMax = Math.max(rMax, x); }
    if (rowInk >= 3) {
      if (ny0 < 0) ny0 = y;
      ny1 = y; gap = 0; nx0 = Math.min(nx0, rMin); nx1 = Math.max(nx1, rMax);
      if (ny1 - ny0 >= Math.max(10, Math.round(h * 0.065))) break;
    } else if (ny0 >= 0 && ++gap >= 3) break;
  }
  if (ny0 < 0 || nx1 - nx0 < 6) return 'solid';
  const [ar, ag, ab] = parseHexRgb(palette.accent), [pr, pg, pb] = parseHexRgb(palette.primary);
  const accVivid = pixelMetrics(ar, ag, ab).sat >= 0.25 && rgbD(ar, ag, ab, pr, pg, pb) >= 40, midX = (nx0 + nx1) / 2;
  let lInk = 0, rInk = 0, lAcc = 0, rAcc = 0;
  for (let y = ny0; y <= ny1; y++) for (let x = nx0; x <= nx1; x++) {
    const i = (y * w + x) * 4;
    if (!isInk(rgba, i, headerBox.isDark)) continue;
    const dAcc = rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, ar, ag, ab);
    const acc = accVivid && dAcc <= 78 && dAcc < rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, pr, pg, pb);
    if (x <= midX) { lInk++; if (acc) lAcc++; } else { rInk++; if (acc) rAcc++; }
  }
  if (accVivid && Math.max(lAcc, rAcc) >= 4 && Math.abs(lAcc / Math.max(1, lInk) - rAcc / Math.max(1, rInk)) >= 0.22) return 'two-tone-accent';
  return rInk >= 4 && lInk / Math.max(1, Math.floor(midX) - nx0 + 1) >= (rInk / Math.max(1, nx1 - Math.floor(midX))) * 1.22 ? 'weight-contrast' : 'solid';
}

/** Checks whether upper accent pill(s) contain bright white text ink. */
export function detectPillInteriorInk(rgba: Uint8ClampedArray, w: number, h: number, allShapes: TracedVectorShape[]): NonNullable<UniversalCloneSpec['pillInk']> {
  let lightPx = 0, tot = 0;
  for (const p of allShapes) {
    const sw = p.bounds.x1 - p.bounds.x0, sh = p.bounds.y1 - p.bounds.y0;
    if (p.role !== 'accent' || sw < 90 || sw > 380 || sh < 18 || sh > 70 || p.bounds.y0 < 120 || p.bounds.y0 > 520) continue;
    for (let y = toPxY(p.bounds.y0 + sh * 0.2, h); y <= toPxY(p.bounds.y1 - sh * 0.2, h); y++)
      for (let x = toPxX(p.bounds.x0 + sw * 0.12, w); x <= toPxX(p.bounds.x1 - sw * 0.12, w); x++) { if (lumAt(rgba, w, h, x, y) > 0.78) lightPx++; tot++; }
  }
  return tot > 0 && lightPx >= 3 && lightPx / tot >= 0.03 && lightPx / tot <= 0.70 ? 'white' : 'auto';
}

/** Detects short accent underlines spanning < 65% of main column width beneath headings. */
export function detectMainTextUnderline(rgba: Uint8ClampedArray, w: number, h: number, mainCol: ContentColumnBox, palette: UniversalCloneSpec['palette']): boolean {
  const [ar, ag, ab] = parseHexRgb(palette.accent), mx0 = toPxX(mainCol.x0, w), mx1 = toPxX(mainCol.x1, w), colW = Math.max(1, mx1 - mx0 + 1);
  const isAcc = (x: number, y: number) => { const i = (clamp(y, 0, h - 1) * w + x) * 4, pm = pixelMetrics(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!); return rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, ar, ag, ab) <= 92 || (pm.sat >= 0.24 && pm.lum < 0.86); };
  for (let y = toPxY(mainCol.yStart, h) + 6; y <= toPxY(1320, h) - 5; y++) {
    const [bestRun, bestX0] = maxHorizRun(mx0, mx1, (x) => isAcc(x, y));
    if (bestRun < colW * 0.12 || bestRun >= colW * 0.65) continue;
    let gap2 = 0, gap3 = 0, belowAcc = 0, aboveInk = 0;
    for (let x = bestX0; x < bestX0 + bestRun; x++) {
      if (!isInk(rgba, (clamp(y - 2, 0, h - 1) * w + x) * 4, mainCol.isDark) && !isAcc(x, y - 2)) gap2++;
      if (!isInk(rgba, (clamp(y - 3, 0, h - 1) * w + x) * 4, mainCol.isDark) && !isAcc(x, y - 3)) gap3++;
      if (isAcc(x, y + 4)) belowAcc++;
      for (let dy = 4; dy <= 18; dy++) if (isInk(rgba, (clamp(y - dy, 0, h - 1) * w + x) * 4, mainCol.isDark)) { aboveInk++; break; }
    }
    if (Math.max(gap2, gap3) >= bestRun * 0.65 && belowAcc < bestRun * 0.25 && aboveInk >= bestRun * 0.35) return true;
  }
  return false;
}

/** Detects whether light-sidebar headings are horizontally centered and un-underlined. */
export function detectSidebarHeadingAlign(
  rgba: Uint8ClampedArray, w: number, h: number, ink: Uint8Array, leftCol: ContentColumnBox, rightCol?: ContentColumnBox,
): { sidebarHeadingAlign: 'left' | 'center'; isCenteredClean: boolean } {
  const sideCol = !rightCol ? undefined : leftCol.isDark ? leftCol : rightCol.isDark ? rightCol : (leftCol.x1 - leftCol.x0 <= rightCol.x1 - rightCol.x0 ? leftCol : rightCol);
  if (!sideCol || sideCol.isDark) return { sidebarHeadingAlign: 'left', isCenteredClean: false };
  const sx0 = toPxX(sideCol.x0, w), sx1 = toPxX(sideCol.x1, w), sw = Math.max(1, sx1 - sx0 + 1), sy1 = toPxY(1280, h);
  let centered = 0, underlined = 0, leftAligned = 0;
  for (let y = toPxY(Math.max(sideCol.yStart, 180), h); y <= sy1; ) {
    let bMin = sx1, bMax = sx0, bEnd = y;
    for (; bEnd <= sy1; bEnd++) {
      let hits = 0;
      for (let x = sx0; x <= sx1; x++) if (ink[bEnd * w + x]) { hits++; bMin = Math.min(bMin, x); bMax = Math.max(bMax, x); }
      if (hits < 2) break;
    }
    const bh = bEnd - y, bw = bMax - bMin + 1;
    if (bh >= 2 && bh <= Math.max(10, Math.round(h * 0.018)) && bw >= sw * 0.15 && bw <= sw * 0.72) {
      const lm = bMin - sx0, rm = sx1 - bMax;
      if (lm >= sw * 0.08 && rm >= sw * 0.08 && Math.abs((bMin + bMax) / 2 - (sx0 + sx1) / 2) <= sw * 0.14) {
        centered++;
        for (let uy = bEnd + 1, rHits = 0; uy <= Math.min(sy1, bEnd + 5); uy++, rHits = 0) {
          for (let x = sx0; x <= sx1; x++) if (lumAt(rgba, w, h, x, uy) < 0.76) rHits++;
          if (rHits >= sw * 0.25) { underlined++; break; }
        }
      } else if (lm <= sw * 0.07 && rm >= sw * 0.16) leftAligned++;
    }
    y = bEnd + 1;
  }
  return centered >= 2 || (centered >= 1 && leftAligned === 0) ? { sidebarHeadingAlign: 'center', isCenteredClean: underlined === 0 } : { sidebarHeadingAlign: 'left', isCenteredClean: false };
}

/** Detects thin full-width horizontal divider rules inside a light sidebar. */
export function detectLightSidebarDividers(
  rgba: Uint8ClampedArray, w: number, h: number, leftCol: ContentColumnBox, rightCol: ContentColumnBox | undefined, palette: UniversalCloneSpec['palette'],
): { sidebarDividerStyle: 'solid'; sidebarDividerColorRole: 'primary' | 'dividers' } | null {
  if (!rightCol || leftCol.isDark || rightCol.isDark) return null;
  const sideCol = leftCol.x1 - leftCol.x0 <= rightCol.x1 - rightCol.x0 ? leftCol : rightCol;
  const x0 = toPxX(sideCol.x0 + 6, w), x1 = toPxX(sideCol.x1 - 6, w), innerW = Math.max(1, x1 - x0 + 1), [pr, pg, pb] = parseHexRgb(palette.primary);
  for (let y = toPxY(Math.max(sideCol.yStart, 180), h) + 3, y1 = toPxY(1300, h); y <= y1 - 6; y++) {
    const [bestRun, bestX0] = maxHorizRun(x0, x1, (x) => { const i = (y * w + x) * 4, pm = pixelMetrics(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!); return pm.lum < 0.76 || pm.sat >= 0.18; });
    const bestMid = bestX0 + Math.floor(bestRun / 2), bestX1 = bestX0 + bestRun - 1;
    let thick = 1, bgA = 0, bgB = 0;
    if (bestRun < innerW * 0.38) continue;
    while (thick <= 5 && y + thick <= y1 && lumAt(rgba, w, h, bestMid, y + thick) < 0.82) thick++;
    if (thick > 5) continue;
    for (let x = bestX0; x <= bestX1; x++) { if (lumAt(rgba, w, h, x, y - 2) >= 0.82) bgA++; if (lumAt(rgba, w, h, x, y + thick + 1) >= 0.82) bgB++; }
    if (bgA >= bestRun * 0.78 && bgB >= bestRun * 0.78) {
      let yBest = y, minLum = 2;
      for (let yy = y; yy < y + thick; yy++) { const l = lumAt(rgba, w, h, bestMid, yy); if (l < minLum) { minLum = l; yBest = yy; } }
      const mi = (yBest * w + bestMid) * 4, pm = pixelMetrics(rgba[mi]!, rgba[mi + 1]!, rgba[mi + 2]!);
      return { sidebarDividerStyle: 'solid', sidebarDividerColorRole: rgbD(rgba[mi]!, rgba[mi + 1]!, rgba[mi + 2]!, pr, pg, pb) <= 108 || pm.lum < 0.68 || pm.sat >= 0.14 ? 'primary' : 'dividers' };
    }
  }
  return null;
}

/** Measures median vertical capsule bar thickness mapped to [10, 16] CSS px. */
export function measureCapsuleBarWidthPx(allShapes: TracedVectorShape[], rgba: Uint8ClampedArray, w: number, h: number, primaryHex: string, accentHex: string): number {
  const vbW = allShapes.filter((s) => (s.role === 'primary' || s.role === 'accent') && s.bounds.x1 - s.bounds.x0 >= 10 && s.bounds.x1 - s.bounds.x0 <= 42 && s.bounds.y1 - s.bounds.y0 >= 68 && s.bounds.x0 >= 120 && s.bounds.x1 <= 880 && s.bounds.y0 >= 360).map((s) => s.bounds.x1 - s.bounds.x0);
  if (vbW.length === 0) {
    const [pr, pg, pb] = parseHexRgb(primaryHex), [ar, ag, ab] = parseHexRgb(accentHex), minH = toPxY(68, h), minW = Math.max(3, toPxX(10, w)), maxW = toPxX(42, w);
    for (let x = toPxX(120, w), run = 0; x <= toPxX(880, w); x++) {
      let best = 0, cur = 0;
      for (let y = toPxY(420, h); y <= toPxY(1360, h); y++) { const i = (y * w + x) * 4; cur = rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, pr, pg, pb) <= 64 || rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, ar, ag, ab) <= 64 ? cur + 1 : 0; if (cur > best) best = cur; }
      if (best >= minH) run++; else { if (run >= minW && run <= maxW) vbW.push((run / w) * VIEWBOX_W); run = 0; }
    }
  }
  if (vbW.length === 0) return 14;
  vbW.sort((a, b) => a - b);
  return clamp(Math.round(vbW[Math.floor(vbW.length / 2)]! * 0.794), 10, 16);
}

/** Scans left margin of experience blocks for repeated bullet clusters vs clean prose. */
export function detectEntryBodyStyle(rgba: Uint8ClampedArray, w: number, h: number, mainCol: ContentColumnBox): NonNullable<UniversalCloneSpec['entryBodyStyle']> {
  const mx0 = toPxX(mainCol.x0, w), mx1 = toPxX(mainCol.x1, w), maxX = mx0 + Math.floor((mx1 - mx0 + 1) * 0.45);
  const my0 = toPxY(Math.max(mainCol.yStart, 340), h), my1 = toPxY(1340, h), buckets = new Map<number, number[]>();
  const maxBW = Math.max(5, Math.round(w * 0.015)), minGap = Math.max(3, Math.round(w * 0.008)), minTxt = Math.max(12, Math.round(w * 0.04)), maxBH = Math.max(6, Math.round(h * 0.012));
  const countX = (x0: number, x1: number, y: number, want: boolean) => { let n = 0; while (x0 + n <= x1 && isInk(rgba, (y * w + x0 + n) * 4, mainCol.isDark) === want) n++; return n; };
  for (let y = my0 + 3; y <= my1 - 3; y++) {
    let lx = -1, txt = 0, vSpan = 1;
    for (let x = mx0; x <= maxX; x++) if (isInk(rgba, (y * w + x) * 4, mainCol.isDark)) { lx = x; break; }
    const runW = lx < 0 ? 0 : countX(lx, Math.min(mx1, lx + maxBW + 1), y, true);
    const gap = runW < 1 || runW > maxBW ? 0 : countX(lx + runW, Math.min(mx1, lx + runW + minGap + 16), y, false);
    if (gap < minGap) continue;
    for (let tx = lx + runW + gap; tx <= Math.min(mx1, lx + runW + gap + minTxt * 2); tx++) if (isInk(rgba, (y * w + tx) * 4, mainCol.isDark)) txt++;
    if (txt < Math.max(4, Math.floor(minTxt * 0.35))) continue;
    for (const dir of [-1, 1] as const) for (let dy = 1; dy <= maxBH && y + dir * dy >= my0 && y + dir * dy <= my1 && isInk(rgba, ((y + dir * dy) * w + lx) * 4, mainCol.isDark); dy++) vSpan++;
    if (vSpan > maxBH) continue;
    const key = Math.round(lx / Math.max(4, Math.round(w * 0.012))), ys = buckets.get(key) ?? [];
    if (ys.length === 0 || y - ys[ys.length - 1]! >= Math.max(6, Math.round(h * 0.014))) ys.push(y);
    buckets.set(key, ys);
  }
  return [...buckets.values()].some((ys) => ys.length >= 3) ? 'bullets' : 'prose';
}
