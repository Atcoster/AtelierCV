import type { TracedVectorShape } from '@/types';
import { encodePrimitiveRing } from './primitive-fit';

type Pt = readonly [number, number];
const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dot = (a: Pt, b: Pt): number => a[0] * b[0] + a[1] * b[1];
const normVec = (x: number, y: number): Pt => { const l = Math.hypot(x, y); return l < 1e-6 ? [1, 0] : [x / l, y / l]; };
const fmt = (v: number): string => { const r = Math.round(v * 10) / 10; return Math.abs(r) < 0.05 ? '0' : r.toFixed(1).replace(/\.0$/, ''); };

function perpDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function simplifyRdp(pts: readonly Pt[], eps: number): Pt[] {
  if (pts.length <= 3) return [...pts];
  let maxD = 0, idx = 0, end = pts.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpDist(pts[i]!, pts[0]!, pts[end]!);
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD <= eps) return [pts[0]!, pts[end]!];
  return [...simplifyRdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...simplifyRdp(pts.slice(idx), eps)];
}

function snapAxisRuns(ring: Pt[], vbW: number, vbH: number): Pt[] {
  const pts: [number, number][] = ring.map(([x, y]) => [x, y]);
  const n = pts.length;
  for (const axis of [0, 1] as const) {
    const other = axis === 0 ? 1 : 0, maxC = axis === 0 ? vbW : vbH;
    for (let i = 0; i < n; ) {
      let minA = pts[i]![axis], maxA = minA, minO = pts[i]![other], maxO = minO, j = i;
      while (j + 1 < n) {
        const na = pts[j + 1]![axis], no = pts[j + 1]![other];
        if (Math.max(maxA, na) - Math.min(minA, na) > 4.5) break;
        minA = Math.min(minA, na); maxA = Math.max(maxA, na);
        minO = Math.min(minO, no); maxO = Math.max(maxO, no);
        j++;
      }
      if (j > i && maxO - minO >= 45 && Math.abs(pts[j]![other] - pts[i]![other]) >= 45) {
        let sum = 0, z = false, m = false;
        for (let k = i; k <= j; k++) { const v = pts[k]![axis]; if (v === 0) z = true; if (v === maxC) m = true; sum += v; }
        const val = z ? 0 : m ? maxC : sum / (j - i + 1);
        for (let k = i; k <= j; k++) pts[k]![axis] = val;
        i = j + 1;
      } else i++;
    }
  }
  const clean: Pt[] = [];
  for (let idx = 0; idx < n; idx++) {
    const a = pts[(idx - 1 + n) % n]!, b = pts[idx]!, c = pts[(idx + 1) % n]!;
    if (perpDist(b, a, c) <= 0.35 && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0) continue;
    if (clean.length === 0 || dist(clean[clean.length - 1]!, b) >= 1.0) clean.push(b);
  }
  if (clean.length > 2 && dist(clean[0]!, clean[clean.length - 1]!) < 1.0) clean.pop();
  return clean;
}

function generateCubic(pts: readonly Pt[], u: readonly number[], tHat1: Pt, tHat2: Pt): [Pt, Pt] {
  const p0 = pts[0]!, p3 = pts[pts.length - 1]!;
  let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
  for (let i = 0; i < pts.length; i++) {
    const t = u[i]!, mt = 1 - t, b0 = mt * mt * mt, b1 = 3 * mt * mt * t, b2 = 3 * mt * t * t, b3 = t * t * t;
    const a1: Pt = [tHat1[0] * b1, tHat1[1] * b1], a2: Pt = [tHat2[0] * b2, tHat2[1] * b2];
    c00 += dot(a1, a1); c01 += dot(a1, a2); c11 += dot(a2, a2);
    const rx = pts[i]![0] - (p0[0] * (b0 + b1) + p3[0] * (b2 + b3)), ry = pts[i]![1] - (p0[1] * (b0 + b1) + p3[1] * (b2 + b3));
    x0 += a1[0] * rx + a1[1] * ry; x1 += a2[0] * rx + a2[1] * ry;
  }
  const segLen = dist(p0, p3), det = c00 * c11 - c01 * c01;
  let a1 = segLen / 3, a2 = segLen / 3;
  if (Math.abs(det) > 1e-9) {
    const k1 = (x0 * c11 - x1 * c01) / det, k2 = (c00 * x1 - c01 * x0) / det;
    if (k1 >= 1e-6 * segLen && k2 >= 1e-6 * segLen && k1 <= segLen * 2.5 && k2 <= segLen * 2.5) { a1 = k1; a2 = k2; }
  }
  return [[p0[0] + tHat1[0] * a1, p0[1] + tHat1[1] * a1], [p3[0] + tHat2[0] * a2, p3[1] + tHat2[1] * a2]];
}

function fitCubic(pts: readonly Pt[], tHat1: Pt, tHat2: Pt, errTol: number, depth: number, out: string[]): void {
  const m = pts.length;
  if (m <= 2) { out.push(`L${fmt(pts[m - 1]![0])} ${fmt(pts[m - 1]![1])}`); return; }
  const u = new Array<number>(m).fill(0);
  for (let i = 1; i < m; i++) u[i] = u[i - 1]! + dist(pts[i]!, pts[i - 1]!);
  if (u[m - 1]! < 1e-5) return;
  for (let i = 1; i < m; i++) u[i] = u[i]! / u[m - 1]!;
  const p0 = pts[0]!, p3 = pts[m - 1]!, [c1, c2] = generateCubic(pts, u, tHat1, tHat2);
  let maxErr = 0, splitIdx = Math.floor(m / 2);
  for (let i = 1; i < m - 1; i++) {
    const t = u[i]!, mt = 1 - t, b0 = mt * mt * mt, b1 = 3 * mt * mt * t, b2 = 3 * mt * t * t, b3 = t * t * t;
    const d = Math.hypot(b0 * p0[0] + b1 * c1[0] + b2 * c2[0] + b3 * p3[0] - pts[i]![0], b0 * p0[1] + b1 * c1[1] + b2 * c2[1] + b3 * p3[1] - pts[i]![1]);
    if (d > maxErr) { maxErr = d; splitIdx = i; }
  }
  if (maxErr <= errTol || depth >= 6 || m <= 3) {
    out.push(`C${fmt(c1[0])} ${fmt(c1[1])} ${fmt(c2[0])} ${fmt(c2[1])} ${fmt(p3[0])} ${fmt(p3[1])}`);
    return;
  }
  const sIdx = Math.max(1, Math.min(m - 2, splitIdx));
  const tCen = normVec(pts[sIdx - 1]![0] - pts[sIdx + 1]![0], pts[sIdx - 1]![1] - pts[sIdx + 1]![1]);
  fitCubic(pts.slice(0, sIdx + 1), tHat1, tCen, errTol, depth + 1, out);
  fitCubic(pts.slice(sIdx), [-tCen[0], -tCen[1]], tHat2, errTol, depth + 1, out);
}

function armVec(ring: readonly Pt[], i: number, step: -1 | 1): Pt {
  const n = ring.length, p0 = ring[i]!;
  let cur = i;
  for (let s = 1; s <= Math.max(1, Math.floor(n / 2)); s++) { cur = (i + step * s + n) % n; if (dist(p0, ring[cur]!) >= 18) break; }
  return step < 0 ? normVec(p0[0] - ring[cur]![0], p0[1] - ring[cur]![1]) : normVec(ring[cur]![0] - p0[0], ring[cur]![1] - p0[1]);
}

function encodeRing(ring: readonly Pt[], vbW: number, vbH: number, errTol: number): string {
  const n = ring.length;
  const cum = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) cum[i] = cum[i - 1]! + dist(ring[i - 1]!, ring[i]!);
  const perim = cum[n - 1]! + dist(ring[n - 1]!, ring[0]!);
  const cands: { idx: number; isBound: boolean; score: number; protect: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const a = ring[(i - 1 + n) % n]!, b = ring[i]!, c = ring[(i + 1) % n]!;
    const bx = (b[0] === 0 || b[0] === vbW) && (a[0] === b[0]) !== (c[0] === b[0]);
    const by = (b[1] === 0 || b[1] === vbH) && (a[1] === b[1]) !== (c[1] === b[1]);
    if (bx || by) { cands.push({ idx: i, isBound: true, score: -2, protect: true }); continue; }
    const dVal = dot(armVec(ring, i, -1), armVec(ring, i, 1));
    if (dVal < 0.74) {
      const localDot = dot(normVec(b[0] - a[0], b[1] - a[1]), normVec(c[0] - b[0], c[1] - b[1]));
      cands.push({ idx: i, isBound: false, score: dVal, protect: localDot < 0.74 && dist(a, b) >= 7.5 && dist(b, c) >= 7.5 });
    }
  }
  cands.sort((x, y) => x.score - y.score || x.idx - y.idx);
  const kept: typeof cands = [];
  for (const c of cands) {
    const sup = !c.isBound && kept.some((k) => { const d = Math.abs(cum[k.idx]! - cum[c.idx]!); const rd = Math.min(d, perim - d); return rd <= 22 && (rd <= 6 || !c.protect); });
    if (!sup) kept.push(c);
  }
  const corners = kept.sort((x, y) => x.idx - y.idx).map((c) => c.idx);
  return encodePrimitiveRing(ring, corners, vbW, vbH, errTol, (pts, t1, t2, tol, out) => fitCubic(pts, t1, t2, tol, 0, out));
}

/** Simplifies traced pixel polygons and fits sharp corners, geometric primitives, and cubic Béziers. */
export function fitPolygonToSvgPath(
  rawPts: ReadonlyArray<Pt>, srcW: number, srcH: number, viewBoxW: number, viewBoxH: number,
): { d: string; bounds: TracedVectorShape['bounds'] } {
  if (rawPts.length < 3) return { d: '', bounds: { x0: 0, y0: 0, x1: 0, y1: 0 } };
  const sx = viewBoxW / srcW, sy = viewBoxH / srcH;
  const snap = (v: number, max: number) => (v <= 10 ? 0 : v >= max - 10 ? max : v);
  const scaled: Pt[] = rawPts.map(([x, y]) => [snap(x * sx, viewBoxW), snap(y * sy, viewBoxH)]);
  const rdp = simplifyRdp([...scaled, scaled[0]!], 1.8).slice(0, -1);
  const ring = rdp.length >= 3 ? snapAxisRuns(rdp, viewBoxW, viewBoxH) : [];
  if (ring.length < 3) return { d: '', bounds: { x0: 0, y0: 0, x1: 0, y1: 0 } };
  let x0 = viewBoxW, y0 = viewBoxH, x1 = 0, y1 = 0;
  for (const [x, y] of ring) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  let d = encodeRing(ring, viewBoxW, viewBoxH, 2.2);
  if (d.length >= 4000) d = encodeRing(ring, viewBoxW, viewBoxH, 5.5);
  if (d.length >= 4000) d = encodeRing(ring, viewBoxW, viewBoxH, 14);
  return { d, bounds: { x0: Math.round(x0), y0: Math.round(y0), x1: Math.round(x1), y1: Math.round(y1) } };
}
