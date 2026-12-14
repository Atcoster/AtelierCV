export type Pt = readonly [number, number];
export type CubicFitter = (pts: readonly Pt[], t1: Pt, t2: Pt, errTol: number, out: string[]) => void;

type LinePrim = { kind: 'line'; pts: Pt[]; u: Pt; n: Pt; c: number };
type ArcPrim = { kind: 'arc'; pts: Pt[]; cx: number; cy: number; r: number; a0: number; sweep: number };
type Prim = LinePrim | ArcPrim | { kind: 'free'; pts: Pt[] };

const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dot = (a: Pt, b: Pt): number => a[0] * b[0] + a[1] * b[1];
const normVec = (x: number, y: number): Pt => { const l = Math.hypot(x, y); return l < 1e-6 ? [1, 0] : [x / l, y / l]; };
const wrapPos = (a: number): number => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
const fmt = (v: number): string => { const r = Number.isFinite(v) ? Math.round(v * 10) / 10 : 0; return Math.abs(r) < 0.05 ? '0' : r.toFixed(1).replace(/\.0$/, ''); };
const centroid = (pts: readonly Pt[]): Pt => {
  let sx = 0, sy = 0; for (const p of pts) { sx += p[0]; sy += p[1]; } return [sx / pts.length, sy / pts.length];
};

function pruneJaggyCorners(ring: readonly Pt[], rawCorners: readonly number[]): number[] {
  const corners = [...rawCorners];
  for (let changed = true; changed && corners.length > 2; ) {
    changed = false;
    for (let k = 0, m = corners.length; k < m; k++) {
      const a = ring[corners[(k - 1 + m) % m]!]!, b = ring[corners[k]!]!, c = ring[corners[(k + 1) % m]!]!;
      const l1 = dist(a, b), l2 = dist(b, c);
      if (l1 >= 8 || l2 >= 8) continue;
      const cosA = l1 > 1e-6 && l2 > 1e-6 ? ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (l1 * l2) : 1;
      if (Math.acos(Math.max(-1, Math.min(1, cosA))) < (40 * Math.PI) / 180) { corners.splice(k, 1); changed = true; break; }
    }
  }
  return corners;
}

/** Total-Least-Squares line fit with arc-length weighting and 0/90/45/135 angle snapping. */
export function fitLineTls(pts: Pt[], vbW: number, vbH: number): LinePrim | null {
  const m = pts.length;
  if (m < 2) return null;
  const p0 = pts[0]!, p1 = pts[m - 1]!, len = dist(p0, p1);
  if (m > 2 && len < 1e-3) return null;
  const w = pts.map((_, i) => (0.5 * ((i > 0 ? dist(pts[i]!, pts[i - 1]!) : 0) + (i + 1 < m ? dist(pts[i + 1]!, pts[i]!) : 0))) || 1);
  let mx = 0, my = 0, wSum = 0, sxx = 0, syy = 0, sxy = 0, maxDev = 0, sumSq = 0;
  for (let i = 0; i < m; i++) { mx += w[i]! * pts[i]![0]; my += w[i]! * pts[i]![1]; wSum += w[i]!; }
  mx /= wSum; my /= wSum;
  for (let i = 0; i < m; i++) { const dx = pts[i]![0] - mx, dy = pts[i]![1] - my; sxx += w[i]! * dx * dx; syy += w[i]! * dy * dy; sxy += w[i]! * dx * dy; }
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  let u: Pt = Math.hypot(sxx - syy, 2 * sxy) > 1e-9 ? [Math.cos(th), Math.sin(th)] : normVec(p1[0] - p0[0], p1[1] - p0[1]);
  if (u[0] * (p1[0] - p0[0]) + u[1] * (p1[1] - p0[1]) < 0) u = [-u[0], -u[1]];
  let n: Pt = [-u[1], u[0]], c = n[0] * mx + n[1] * my;
  for (let i = 0; i < m; i++) { const d = Math.abs(n[0] * pts[i]![0] + n[1] * pts[i]![1] - c); if (d > maxDev) maxDev = d; sumSq += w[i]! * d * d; }
  if (maxDev > Math.max(3.6, Math.min(12, 0.025 * len)) || Math.sqrt(sumSq / wSum) > Math.max(1.9, Math.min(5.6, 0.0125 * len))) return null;
  const deg = (Math.atan2(u[1], u[0]) * 180) / Math.PI, s90 = Math.round(deg / 90) * 90, s45 = Math.round((deg - 45) / 90) * 90 + 45;
  const rad = Math.abs(deg - s90) <= 3.5 ? (s90 * Math.PI) / 180 : len >= 60 && Math.abs(deg - s45) <= 2.5 ? (s45 * Math.PI) / 180 : null;
  if (rad !== null) {
    u = [Math.cos(rad), Math.sin(rad)]; n = [-u[1], u[0]]; c = n[0] * mx + n[1] * my;
    if ((Math.abs(u[0]) < 1e-6 && p0[0] === p1[0] && (p0[0] === 0 || p0[0] === vbW)) ||
        (Math.abs(u[1]) < 1e-6 && p0[1] === p1[1] && (p0[1] === 0 || p0[1] === vbH))) c = n[0] * p0[0] + n[1] * p0[1];
  }
  return { kind: 'line', pts, u, n, c };
}

/** Kasa least-squares circular arc fit with sweep direction detection. */
export function fitCircleKasa(pts: Pt[], closed = false): ArcPrim | null {
  const sample = closed || dist(pts[0]!, pts[pts.length - 1]!) >= 1e-3 ? pts : pts.slice(0, -1), n = sample.length;
  if (n < 8) return null;
  const [mx, my] = centroid(sample);
  let suu = 0, svv = 0, suv = 0, r1 = 0, r2 = 0, maxDev = 0, sumSq = 0;
  for (const p of sample) { const u = p[0] - mx, v = p[1] - my, q = u * u + v * v; suu += u * u; svv += v * v; suv += u * v; r1 += u * q; r2 += v * q; }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-6) return null;
  const a = (0.5 * (r1 * svv - r2 * suv)) / det, b = (0.5 * (suu * r2 - suv * r1)) / det;
  const cx = mx + a, cy = my + b, r = Math.sqrt(a * a + b * b + (suu + svv) / n);
  if (!Number.isFinite(r) || r < 10 || r > 1500) return null;
  for (const p of sample) { const d = Math.abs(Math.hypot(p[0] - cx, p[1] - cy) - r); if (d > maxDev) maxDev = d; sumSq += d * d; }
  if (Math.sqrt(sumSq / n) > 1.3 || maxDev > 3.0) return null;
  const p0 = pts[0]!, p1 = closed ? pts[0]! : pts[pts.length - 1]!, a0 = Math.atan2(p0[1] - cy, p0[0] - cx);
  let sweep: number;
  if (closed || dist(p0, p1) < 1e-3) {
    const q1 = sample[Math.floor(n / 4)]!;
    sweep = wrapPos(Math.atan2(q1[1] - cy, q1[0] - cx) - a0) < Math.PI ? 2 * Math.PI : -2 * Math.PI;
  } else {
    const pm = pts[Math.floor(pts.length / 2)]!, ccwTot = wrapPos(Math.atan2(p1[1] - cy, p1[0] - cx) - a0);
    sweep = wrapPos(Math.atan2(pm[1] - cy, pm[0] - cx) - a0) < ccwTot ? ccwTot : -(2 * Math.PI - ccwTot);
  }
  return Math.abs(sweep) >= (20 * Math.PI) / 180 ? { kind: 'arc', pts, cx, cy, r, a0, sweep } : null;
}

function emitArcCubics(arc: ArcPrim, sPt: Pt, ePt: Pt, out: string[]): void {
  const segs = Math.max(1, Math.ceil(Math.abs(arc.sweep) / (Math.PI / 2))), d = arc.sweep / segs;
  const k = Math.abs((4 / 3) * Math.tan(d / 4) * arc.r), sign = Math.sign(d);
  for (let i = 0; i < segs; i++) {
    const t1 = arc.a0 + i * d, t2 = arc.a0 + (i + 1) * d;
    const q0 = i === 0 ? sPt : [arc.cx + arc.r * Math.cos(t1), arc.cy + arc.r * Math.sin(t1)];
    const q3 = i === segs - 1 ? ePt : [arc.cx + arc.r * Math.cos(t2), arc.cy + arc.r * Math.sin(t2)];
    out.push(`C${fmt(q0[0] - k * sign * Math.sin(t1))} ${fmt(q0[1] + k * sign * Math.cos(t1))} ${fmt(q3[0] + k * sign * Math.sin(t2))} ${fmt(q3[1] - k * sign * Math.cos(t2))} ${fmt(q3[0])} ${fmt(q3[1])}`);
  }
}

function smoothChain(pts: readonly Pt[]): Pt[] {
  const m = pts.length;
  if (m <= 2) return [...pts];
  return pts.map((p, i) => {
    if (i === 0 || i === m - 1) return p;
    const rad = Math.min(2, i, m - 1 - i);
    let sx = 0, sy = 0, cnt = 0;
    for (let j = i - rad; j <= i + rad; j++) { sx += pts[j]![0]; sy += pts[j]![1]; cnt++; }
    return [sx / cnt, sy / cnt] as const;
  });
}

function mergeColinearLines(prims: Prim[], vbW: number, vbH: number): void {
  const cos8 = Math.cos((8 * Math.PI) / 180);
  for (let merged = true; merged && prims.length > 2; ) {
    merged = false;
    for (let i = 0; i < prims.length; i++) {
      const j = (i + 1) % prims.length, a = prims[i]!, b = prims[j]!;
      if (a.kind !== 'line' || b.kind !== 'line' || dot(a.u, b.u) <= cos8) continue;
      const refit = fitLineTls([...a.pts, ...b.pts.slice(1)], vbW, vbH);
      if (!refit) continue;
      if (j === 0) { prims[0] = refit; prims.pop(); } else prims.splice(i, 2, refit);
      merged = true; break;
    }
  }
}

function refineLineCorners(prims: Prim[], vbW: number, vbH: number): Pt[] {
  return prims.map((cur, k) => {
    const prev = prims[(k - 1 + prims.length) % prims.length]!, orig = cur.pts[0]!;
    if (prev.kind !== 'line' || cur.kind !== 'line') return orig;
    const det = prev.n[0] * cur.n[1] - prev.n[1] * cur.n[0];
    if (Math.abs(det) < 0.05) return orig;
    const ix = (prev.c * cur.n[1] - cur.c * prev.n[1]) / det, iy = (prev.n[0] * cur.c - cur.n[0] * prev.c) / det;
    const rx = orig[0] === 0 || orig[0] === vbW ? orig[0] : Math.max(0, Math.min(vbW, ix));
    const ry = orig[1] === 0 || orig[1] === vbH ? orig[1] : Math.max(0, Math.min(vbH, iy));
    const maxMove = Math.abs(det) >= 0.35 ? 16 : 6;
    return Number.isFinite(rx) && Number.isFinite(ry) && Math.hypot(rx - orig[0], ry - orig[1]) <= maxMove ? [rx, ry] : orig;
  });
}

/** Classifies ring chains into snapped lines, circular arcs, and smoothed free cubics. */
export function encodePrimitiveRing(
  ring: readonly Pt[], rawCorners: readonly number[], vbW: number, vbH: number, errTol: number, fitCubic: CubicFitter,
): string {
  const n = ring.length;
  const full = rawCorners.length === 0 ? fitCircleKasa([...ring], true) : null;
  if (full) { const s = [`M${fmt(ring[0]![0])} ${fmt(ring[0]![1])}`]; emitArcCubics(full, ring[0]!, ring[0]!, s); return `${s.join(' ')} Z`; }
  const seed = [...rawCorners];
  if (seed.length === 0) for (let k = 0; k < n && seed.length < 4; k += Math.max(1, Math.floor(n / 4))) seed.push(k);
  const corners = pruneJaggyCorners(ring, seed), prims: Prim[] = [];
  for (let k = 0; k < corners.length; k++) {
    const s = corners[k]!, e = corners[(k + 1) % corners.length]!, chain: Pt[] = [ring[s]!];
    for (let idx = (s + 1) % n; idx !== e; idx = (idx + 1) % n) chain.push(ring[idx]!);
    chain.push(ring[e]!);
    prims.push(fitLineTls(chain, vbW, vbH) ?? { kind: 'free', pts: chain });
  }
  mergeColinearLines(prims, vbW, vbH);
  for (let i = 0; i < prims.length; i++) if (prims[i]!.kind === 'free' && prims[i]!.pts.length >= 8) prims[i] = fitCircleKasa(prims[i]!.pts, false) ?? prims[i]!;
  const pts = refineLineCorners(prims, vbW, vbH);
  let lastPt = pts[0]!;
  const segs: string[] = [`M${fmt(lastPt[0])} ${fmt(lastPt[1])}`];
  for (let k = 0; k < prims.length; k++) {
    const p = prims[k]!, sPt = pts[k]!, ePt = pts[(k + 1) % prims.length]!;
    if (p.kind === 'line') { if (k < prims.length - 1 && dist(lastPt, ePt) >= 0.5) { segs.push(`L${fmt(ePt[0])} ${fmt(ePt[1])}`); lastPt = ePt; } }
    else if (p.kind === 'arc') { emitArcCubics(p, sPt, ePt, segs); lastPt = ePt; }
    else {
      const sm = smoothChain(p.pts);
      fitCubic(sm, normVec(sm[1]![0] - sm[0]![0], sm[1]![1] - sm[0]![1]), normVec(sm[sm.length - 2]![0] - sm[sm.length - 1]![0], sm[sm.length - 2]![1] - sm[sm.length - 1]![1]), errTol, segs);
      lastPt = ePt;
    }
  }
  return `${segs.join(' ')} Z`;
}
