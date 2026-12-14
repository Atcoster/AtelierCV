import { pixelMetrics, rgbToHex } from './crop';
import { fillHorizontalPanelGaps, fillPillTextHoles, morphClose1, morphOpen, morphOpenRect, solidifyWideEdgeSidebar } from './morph';

export type ShapeRole = 'primary' | 'accent' | 'surface';

export interface SegmentedStructure {
  palette: { background: string; surface: string; primary: string; accent: string };
  roleMasks: Record<ShapeRole, Uint8Array>;
  roleGrid: Uint8Array; // 0=bg, 1=primary, 2=accent, 3=surface
  roleHexes: Record<ShapeRole, string>;
}

interface ColorCluster {
  r: number; g: number; b: number; count: number; hex: string; lum: number; sat: number;
}

const rgbDist = (r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) =>
  Math.hypot(r1 - r2, g1 - g2, b1 - b2);

function addThinEdgeFrames(
  rgba: Uint8ClampedArray, w: number, h: number, cIdx: Int16Array, targetIdx: number, outMask: Uint8Array,
) {
  const edgeSpan = (isHoriz: boolean, fixedCoord: number) => {
    let hits = 0, len = isHoriz ? w : h;
    for (let t = 0; t < len; t++) if (cIdx[(isHoriz ? fixedCoord : t) * w + (isHoriz ? t : fixedCoord)] === targetIdx) hits++;
    return hits / len >= 0.48;
  };
  const copyStrip = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (cIdx[y * w + x] === targetIdx) outMask[y * w + x] = 1;
  };
  const stripThick = Math.max(5, Math.round(w * 0.022));
  if (edgeSpan(true, 1)) copyStrip(0, 0, w - 1, stripThick);
  if (edgeSpan(true, h - 2)) copyStrip(0, h - 1 - stripThick, w - 1, h - 1);
  if (edgeSpan(false, 1)) copyStrip(0, 0, stripThick, h - 1);
  if (edgeSpan(false, w - 2)) copyStrip(w - 1 - stripThick, 0, w - 1, h - 1);
  void rgba;
}

/** Clusters non-background structural colors, removes thin text via radius-2 opening, and assigns semantic roles. */
export function segmentStructuralShapes(rgba: Uint8ClampedArray, w: number, h: number): SegmentedStructure {
  const n = w * h;
  const hist = new Map<number, { r: number; g: number; b: number; count: number }>();
  for (let i = 0; i < n; i++) {
    const p = i * 4, r = rgba[p]!, g = rgba[p + 1]!, b = rgba[p + 2]!;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = hist.get(key);
    if (e) { e.count++; e.r += r; e.g += g; e.b += b; } else hist.set(key, { r, g, b, count: 1 });
  }

  const clusters: ColorCluster[] = [];
  for (const bin of [...hist.values()].sort((a, b) => b.count - a.count)) {
    const mr = bin.r / bin.count, mg = bin.g / bin.count, mb = bin.b / bin.count;
    const binPm = pixelMetrics(mr, mg, mb);
    const mergeDist = binPm.lum >= 0.85 && binPm.sat < 0.12 ? 18 : 34;
    const match = clusters.find((c) => rgbDist(c.r, c.g, c.b, mr, mg, mb) <= mergeDist);
    if (match) {
      const tot = match.count + bin.count;
      match.r = (match.r * match.count + mr * bin.count) / tot;
      match.g = (match.g * match.count + mg * bin.count) / tot;
      match.b = (match.b * match.count + mb * bin.count) / tot;
      match.count = tot;
      match.hex = rgbToHex(match.r, match.g, match.b);
      const pm = pixelMetrics(match.r, match.g, match.b);
      match.lum = pm.lum; match.sat = pm.sat;
    } else if (clusters.length < 20) {
      clusters.push({ r: mr, g: mg, b: mb, count: bin.count, hex: rgbToHex(mr, mg, mb), lum: binPm.lum, sat: binPm.sat });
    }
  }

  // Pick paper background (highest light neutral cluster or largest overall if dark-theme CV)
  let bgClusterIdx = 0;
  const lightCandidate = clusters.findIndex((c) => c.lum >= 0.86 && c.sat < 0.14 && c.count >= n * 0.15);
  if (lightCandidate >= 0) bgClusterIdx = lightCandidate;
  const bgCluster = clusters[bgClusterIdx] ?? { r: 255, g: 255, b: 255, hex: '#FFFFFF', lum: 1, sat: 0, count: n };
  const backgroundHex = bgCluster.lum >= 0.90 && bgCluster.sat < 0.08 ? '#FFFFFF' : bgCluster.hex;
  const bgThresh = bgCluster.lum >= 0.94 && bgCluster.sat < 0.08 ? 16 : 24;

  const cIdx = new Int16Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const p = i * 4, r = rgba[p]!, g = rgba[p + 1]!, b = rgba[p + 2]!;
    if (rgbDist(r, g, b, bgCluster.r, bgCluster.g, bgCluster.b) <= bgThresh) continue;
    let best = -1, bestD = 54;
    for (let k = 0; k < clusters.length; k++) {
      if (k === bgClusterIdx) continue;
      const d = rgbDist(r, g, b, clusters[k]!.r, clusters[k]!.g, clusters[k]!.b);
      if (d < bestD) { bestD = d; best = k; }
    }
    cIdx[i] = best;
  }

  const gapMaxW = Math.max(8, Math.round(w * 0.034));
  const vBarRy = Math.max(4, Math.round(h * 0.018));
  const openedMasks: Array<{ k: number; mask: Uint8Array; area: number; cluster: ColorCluster }> = [];
  for (let k = 0; k < clusters.length; k++) {
    if (k === bgClusterIdx) continue;
    const cl = clusters[k]!;
    const raw = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (cIdx[i] === k) raw[i] = 1;
    const filled = cl.sat >= 0.22 || cl.lum < 0.45 ? fillPillTextHoles(raw, w, h) : raw;
    const isNeutralDark = cl.sat < 0.18 && cl.lum < 0.38;
    const vbar = cl.lum < 0.58 || cl.sat >= 0.25 ? morphOpenRect(filled, w, h, 1, vBarRy) : null;
    const base = morphOpen(filled, w, h, isNeutralDark ? 2 : 1);
    let mask = base;
    if (vbar) {
      mask = new Uint8Array(n);
      for (let i = 0; i < n; i++) mask[i] = base[i]! | vbar[i]!;
    }
    let rawArea = 0;
    for (let i = 0; i < n; i++) rawArea += mask[i]!;
    if (rawArea >= n * 0.015) mask = morphClose1(mask, w, h);
    if (rawArea >= n * 0.08) {
      fillHorizontalPanelGaps(mask, w, h, gapMaxW);
      if (cl.lum < 0.45) solidifyWideEdgeSidebar(mask, w, h);
    }
    addThinEdgeFrames(rgba, w, h, cIdx, k, mask);
    let area = 0;
    for (let i = 0; i < n; i++) area += mask[i]!;
    const minArea = isNeutralDark ? n * 0.0014 : cl.sat >= 0.22 ? n * 0.0005 : n * 0.0020;
    if (area >= minArea) openedMasks.push({ k, mask, area, cluster: cl });
  }

  // Assign semantic roles cleanly: dark structural -> primary, vivid secondary -> accent, soft tint -> surface
  const roleMasks: Record<ShapeRole, Uint8Array> = {
    primary: new Uint8Array(n), accent: new Uint8Array(n), surface: new Uint8Array(n),
  };
  const roleHexes: Record<ShapeRole, string> = { primary: '#1E293B', accent: '#0EA5E9', surface: '#F1F5F9' };

  const softSurface = openedMasks.filter((m) => m.cluster.lum >= 0.74 && m.cluster.sat < 0.16).sort((a, b) => b.area - a.area)[0];
  const strong = openedMasks.filter((m) => m !== softSurface).sort((a, b) => b.area - a.area);
  const darkDominant = strong.find((m) => m.cluster.lum < 0.44 && m.area >= n * 0.015);
  const primaryEntry = darkDominant ?? strong.find((m) => m.cluster.sat >= 0.22) ?? strong[0];
  const vividAccent = strong.find(
    (m) =>
      m !== primaryEntry &&
      m.cluster.sat >= 0.28 &&
      rgbDist(m.cluster.r, m.cluster.g, m.cluster.b, primaryEntry!.cluster.r, primaryEntry!.cluster.g, primaryEntry!.cluster.b) >= 42,
  );
  const accentEntry =
    vividAccent ??
    strong.find((m) => m !== primaryEntry && rgbDist(m.cluster.r, m.cluster.g, m.cluster.b, primaryEntry!.cluster.r, primaryEntry!.cluster.g, primaryEntry!.cluster.b) >= 42) ??
    strong.find((m) => m !== primaryEntry);
  const surfaceEntry = softSurface ?? strong.find((m) => m !== primaryEntry && m !== accentEntry && m.area >= n * 0.01);

  if (primaryEntry) { roleMasks.primary = primaryEntry.mask; roleHexes.primary = primaryEntry.cluster.hex; }
  if (accentEntry) { roleMasks.accent = accentEntry.mask; roleHexes.accent = accentEntry.cluster.hex; }
  else if (primaryEntry) { roleHexes.accent = primaryEntry.cluster.hex; }
  if (surfaceEntry) { roleMasks.surface = surfaceEntry.mask; roleHexes.surface = surfaceEntry.cluster.hex; }
  else if (darkDominant) { roleHexes.surface = darkDominant.cluster.hex; }

  const roleGrid = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (roleMasks.surface[i]) roleGrid[i] = 3;
    if (roleMasks.primary[i]) roleGrid[i] = 1;
    if (roleMasks.accent[i]) roleGrid[i] = 2;
  }

  return {
    palette: { background: backgroundHex, surface: roleHexes.surface, primary: roleHexes.primary, accent: roleHexes.accent },
    roleMasks, roleGrid, roleHexes,
  };
}
