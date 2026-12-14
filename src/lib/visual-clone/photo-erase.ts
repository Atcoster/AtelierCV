const RAYS = 96;
const COS = Array.from({ length: RAYS }, (_, k) => Math.cos((k * Math.PI * 2) / RAYS));
const SIN = Array.from({ length: RAYS }, (_, k) => Math.sin((k * Math.PI * 2) / RAYS));

export interface PortraitRingMeasurement {
  cx: number; cy: number; outerRadius: number; bandColors: Array<[number, number, number]>; radii: number[]; innerRadius?: number;
}
interface Bin { r: number; g: number; b: number; count: number; }
interface RadiusRow { rho: number; isBand: boolean; agree: number; rgb: [number, number, number]; }

const lum255 = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
const matchesBand = (r: number, g: number, b: number, bands: ReadonlyArray<readonly [number, number, number]>, tolSq = 900) =>
  bands.some(([cr, cg, cb]) => (r - cr) * (r - cr) + (g - cg) * (g - cg) + (b - cb) * (b - cb) <= tolSq);

function addBin(bins: Map<number, Bin>, r: number, g: number, b: number, shift: number): void {
  const key = ((r >> shift) << (shift === 4 ? 8 : 6)) | ((g >> shift) << (shift === 4 ? 4 : 3)) | (b >> shift), e = bins.get(key);
  if (e) { e.r += r; e.g += g; e.b += b; e.count++; } else bins.set(key, { r, g, b, count: 1 });
}

function topBin(bins: Map<number, Bin>): { rgb: [number, number, number]; count: number; tied: boolean } | null {
  let best = 0, tied = false, win: Bin | undefined;
  for (const b of bins.values()) if (b.count > best) { best = b.count; tied = false; win = b; } else if (b.count === best) tied = true;
  return win ? { rgb: [win.r / win.count, win.g / win.count, win.b / win.count], count: best, tied } : null;
}

function stripExteriorPlateau(rows: RadiusRow[], rhoEnd: number, r: number): void {
  let last = rows.length - 1;
  while (last >= 0 && !rows[last]!.isBand) last--;
  if (last < 0 || rows[last]!.rho < rhoEnd - 3) return;
  const endRgb = rows[last]!.rgb, endAgree = rows[last]!.agree;
  const nearEnd = (c: readonly [number, number, number]) => Math.hypot(c[0] - endRgb[0], c[1] - endRgb[1], c[2] - endRgb[2]) <= 34;
  let start = last, lowStart = last + 1;
  for (let j = last - 1; j >= 0; j--) {
    const row = rows[j]!;
    if (!row.isBand) { if (j > 0 && rows[j - 1]!.isBand && nearEnd(rows[j - 1]!.rgb)) continue; break; }
    if (!nearEnd(row.rgb) || (row.agree > endAgree + 0.10 && row.agree >= 0.82)) break;
    start = j;
  }
  const minSpan = Math.min(6, Math.max(4, Math.floor((rhoEnd - r) * 0.5)));
  if (last - start + 1 >= minSpan) for (let k = start; k <= last; k++) rows[k]!.isBand = false;
  for (let j = last; j >= 0 && rows[j]!.rho > r + 2 && rows[j]!.agree < 0.72; j--) lowStart = j;
  if (last - lowStart + 1 >= minSpan) for (let k = lowStart; k <= last; k++) rows[k]!.isBand = false;
}

function sampleRingRows(rgba: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, r0: number, step: number): RadiusRow[] {
  const rhoStart = Math.max(1, Math.round(0.85 * r0)), rhoEnd = Math.min(Math.round(1.6 * r0), Math.min(w, h)), rows: RadiusRow[] = [];
  for (let rho = rhoStart; rho <= rhoEnd; rho++) {
    const bins = new Map<number, Bin>(), pts: Array<[number, number, number]> = [];
    for (let k = 0; k < RAYS; k += step) {
      const sx = Math.round(cx + rho * COS[k]!), sy = Math.round(cy + rho * SIN[k]!);
      if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
      const p = (sy * w + sx) * 4, pr = rgba[p]!, pg = rgba[p + 1]!, pb = rgba[p + 2]!;
      pts.push([pr, pg, pb]); addBin(bins, pr, pg, pb, 5);
    }
    const top = topBin(bins);
    if (!top || pts.length === 0) { rows.push({ rho, isBand: false, agree: 0, rgb: [0, 0, 0] }); continue; }
    let sR = 0, sG = 0, sB = 0, m = 0;
    for (const [pr, pg, pb] of pts) if ((pr - top.rgb[0]) ** 2 + (pg - top.rgb[1]) ** 2 + (pb - top.rgb[2]) ** 2 <= 1024) { sR += pr; sG += pg; sB += pb; m++; }
    rows.push({ rho, isBand: m / pts.length >= 0.5, agree: m / pts.length, rgb: m > 0 ? [sR / m, sG / m, sB / m] : top.rgb });
  }
  stripExteriorPlateau(rows, rhoEnd, r0);
  return rows;
}

function findBandRun(rows: RadiusRow[], maxStartRho: number): [number, number] {
  let bestStart = -1, bestEnd = -1, idx = 0;
  while (idx < rows.length && rows[idx]!.rho <= maxStartRho) {
    if (!rows[idx]!.isBand) { idx++; continue; }
    let endIdx = idx;
    while (endIdx + 1 < rows.length) {
      const next = [1, 2, 3].map((g) => endIdx + g).find((k) => k < rows.length && rows[k]!.isBand) ?? -1;
      if (next < 0) break;
      endIdx = next;
    }
    if (bestEnd < 0 || rows[endIdx]!.rho >= rows[bestEnd]!.rho) { bestStart = idx; bestEnd = endIdx; }
    idx = endIdx + 1;
  }
  return [bestStart, bestEnd];
}

function walkRay(cx: number, cy: number, k: number, w: number, h: number, d0: number, d1: number, keep: (p: number) => boolean): number {
  let out = d0;
  for (let d = Math.round(d0); d <= d1; d++) {
    const sx = Math.round(cx + d * COS[k]!), sy = Math.round(cy + d * SIN[k]!);
    if (sx < 0 || sx >= w || sy < 0 || sy >= h || !keep((sy * w + sx) * 4)) break;
    out = d + 1;
  }
  return out;
}

/** Measures circular portrait ring & halo bands (including near-white) with center refinement across 96 rays. */
export function measurePortraitRing(rgba: Uint8ClampedArray, w: number, h: number, cx0: number, cy0: number, r0: number): PortraitRingMeasurement {
  let cx = cx0, cy = cy0, bestScore = -1;
  for (const offs of [[-18, -9, 0, 9, 18], [-4, 0, 4], [-2, 0, 2]]) {
    const bx = cx, by = cy;
    for (const dy of offs) for (const dx of offs) {
      const rows = sampleRingRows(rgba, w, h, bx + dx, by + dy, r0, 4), [bs, be] = findBandRun(rows, 1.12 * r0);
      if (bs < 0 || rows[be]!.rho < r0 * 0.98) continue;
      let score = -(dx * dx + dy * dy) * 1e-4;
      for (let i = bs; i <= be; i++) if (rows[i]!.isBand) score += (rows[i]!.agree - 0.45) * (rows[i]!.agree >= 0.72 ? 2.5 : 0.4);
      if (score > bestScore) { bestScore = score; cx = bx + dx; cy = by + dy; }
    }
  }
  const rows = sampleRingRows(rgba, w, h, cx, cy, r0, 1);
  let [bestStart, bestEnd] = findBandRun(rows, 1.05 * r0);
  if (bestStart < 0) [bestStart, bestEnd] = findBandRun(rows, 1.14 * r0);
  if (bestStart < 0) return { cx, cy, outerRadius: r0 + 2, bandColors: [], radii: new Array<number>(RAYS).fill(r0 + 2), innerRadius: r0 };
  const outerRadius = rows[bestEnd]!.rho + 2, walkStart = Math.max(r0, outerRadius - 3), maxWalk = outerRadius + 4;
  const bandColors = rows.slice(bestStart, bestEnd + 1).filter((row) => row.isBand).map((row) => row.rgb);
  const rawRadii = Array.from({ length: RAYS }, (_, k) =>
    Math.max(walkStart, walkRay(cx, cy, k, w, h, walkStart, maxWalk, (p) => matchesBand(rgba[p]!, rgba[p + 1]!, rgba[p + 2]!, bandColors, 1764)) - 1));
  const radii = rawRadii.map((_, k) => Math.max(r0, Math.min(maxWalk, [rawRadii[(k + 94) % RAYS]!, rawRadii[(k + 95) % RAYS]!, rawRadii[k]!, rawRadii[(k + 1) % RAYS]!, rawRadii[(k + 2) % RAYS]!].sort((a, b) => a - b)[2]!)));
  return { cx, cy, outerRadius, bandColors, radii, innerRadius: r0 };
}

function buildRayLimits(rgba: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, ring: PortraitRingMeasurement, eraseFullDisk: boolean): number[] {
  const pad = eraseFullDisk ? 3 : 1;
  if (!eraseFullDisk) return ring.radii.map((rad) => rad + pad);
  const farD = Math.min(Math.min(w, h) - 1, Math.round(ring.outerRadius + 10)), startD = Math.round(Math.max(ring.innerRadius ?? 0, ring.outerRadius - 3)), endD = Math.round(ring.outerRadius + 9);
  return ring.radii.map((rad, k) => {
    const fx = Math.round(cx + farD * COS[k]!), fy = Math.round(cy + farD * SIN[k]!), fp = (fy * w + fx) * 4;
    if (fx < 0 || fx >= w || fy < 0 || fy >= h || lum255(rgba[fp]!, rgba[fp + 1]!, rgba[fp + 2]!) >= 76) return rad + pad;
    const fr = rgba[fp]!, fg = rgba[fp + 1]!, fb = rgba[fp + 2]!;
    return Math.max(rad + pad, walkRay(cx, cy, k, w, h, startD, endD, (p) => lum255(rgba[p]!, rgba[p + 1]!, rgba[p + 2]!) >= 88 || Math.hypot(rgba[p]! - fr, rgba[p + 1]! - fg, rgba[p + 2]! - fb) >= 38));
  });
}

/** Scrubs residual ring pixels (or full disk on dark rails) via onion-peel 4-bit majority BFS from known neighbors. */
export function scrubResidualRing(rgba: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, ring: PortraitRingMeasurement, eraseFullDisk = false): void {
  if (!eraseFullDisk && ring.bandColors.length === 0) return;
  const limits = buildRayLimits(rgba, w, h, cx, cy, ring, eraseFullDisk), maxR = Math.max(ring.outerRadius + 10, ...limits) + 2;
  const minDist = eraseFullDisk || ring.innerRadius === undefined ? 0 : 0.85 * ring.innerRadius;
  const x0 = Math.max(0, Math.floor(cx - maxR)), x1 = Math.min(w - 1, Math.ceil(cx + maxR)), y0 = Math.max(0, Math.floor(cy - maxR)), y1 = Math.min(h - 1, Math.ceil(cy + maxR)), known = new Uint8Array(w * h).fill(1);
  let remaining: number[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dist = Math.hypot(x - cx, y - cy), ang = Math.atan2(y - cy, x - cx), bin = Math.round(((ang < 0 ? ang + Math.PI * 2 : ang) / (Math.PI * 2)) * RAYS) % RAYS;
    if (dist < minDist || dist > limits[bin]!) continue;
    const p = (y * w + x) * 4;
    if (eraseFullDisk || matchesBand(rgba[p]!, rgba[p + 1]!, rgba[p + 2]!, ring.bandColors)) { known[y * w + x] = 0; remaining.push(y * w + x); }
  }
  while (remaining.length > 0) {
    const layer: Array<{ idx: number; rgb: [number, number, number] }> = [], next: number[] = [];
    for (const idx of remaining) {
      const x = idx % w, y = (idx - x) / w, bins = new Map<number, Bin>();
      let maxD2 = -1, far: [number, number, number] | null = null;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, np = (ny * w + nx) * 4;
        if ((dx === 0 && dy === 0) || nx < 0 || nx >= w || ny < 0 || ny >= h || known[ny * w + nx] !== 1) continue;
        addBin(bins, rgba[np]!, rgba[np + 1]!, rgba[np + 2]!, 4);
        const d2 = (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy);
        if (d2 > maxD2) { maxD2 = d2; far = [rgba[np]!, rgba[np + 1]!, rgba[np + 2]!]; }
      }
      const top = far ? topBin(bins) : null;
      if (!top) next.push(idx); else layer.push({ idx, rgb: top.tied && far ? far : [Math.round(top.rgb[0]), Math.round(top.rgb[1]), Math.round(top.rgb[2])] });
    }
    if (layer.length === 0) break;
    for (const { idx, rgb } of layer) { const p = idx * 4; rgba[p] = rgb[0]; rgba[p + 1] = rgb[1]; rgba[p + 2] = rgb[2]; rgba[p + 3] = 255; known[idx] = 1; }
    remaining = next;
  }
}
