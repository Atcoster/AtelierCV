import type { ContentColumnBox, TracedVectorShape, UniversalCloneSpec } from '@/types';
import { pixelMetrics } from './crop';
import { VIEWBOX_H, VIEWBOX_W } from './resample';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const toPxX = (vx: number, w: number) => clamp(Math.round((vx / VIEWBOX_W) * w), 0, w - 1);
export const toPxY = (vy: number, h: number) => clamp(Math.round((vy / VIEWBOX_H) * h), 0, h - 1);
export const rgbD = (r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) => Math.hypot(r1 - r2, g1 - g2, b1 - b2);
export const parseHexRgb = (hex: string): readonly [number, number, number] => {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export function detectSidebarDividerStyle(
  rgba: Uint8ClampedArray, w: number, h: number, darkCol?: ContentColumnBox,
): UniversalCloneSpec['sidebarDividerStyle'] {
  if (!darkCol) return 'solid';
  const x0 = toPxX(darkCol.x0 + 25, w), x1 = toPxX(darkCol.x1 - 25, w);
  const y0 = toPxY(Math.max(darkCol.yStart, 350), h), y1 = toPxY(1250, h);
  const innerW = Math.max(1, x1 - x0 + 1);
  const isLight = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return pixelMetrics(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!).lum > 0.36;
  };
  let hasDashed = false, hasSolid = false;
  for (let y = y0 + 3; y <= y1 - 3; y++) {
    let light = 0, trans = 0, prevL = false, firstX = x1, lastX = x0;
    for (let x = x0; x <= x1; x++) {
      const l = isLight(x, y);
      if (l) { light++; if (x < firstX) firstX = x; if (x > lastX) lastX = x; }
      if (x > x0 && l !== prevL) trans++;
      prevL = l;
    }
    if (lastX - firstX < innerW * 0.45) continue;
    let aboveDark = true, belowDark = true;
    for (let dy = 1; dy <= 3; dy++) {
      let cUp = 0, cDn = 0;
      for (let x = x0; x <= x1; x++) { if (isLight(x, y - dy)) cUp++; if (isLight(x, y + dy)) cDn++; }
      if (cUp > 2 && dy >= 2) aboveDark = false;
      if (cDn > 2 && dy >= 2) belowDark = false;
    }
    if (aboveDark && belowDark) {
      if (trans >= 6) hasDashed = true;
      else if (light >= innerW * 0.50) hasSolid = true;
    }
  }
  return hasDashed ? 'dashed' : hasSolid ? 'solid' : 'solid';
}

export function detectVerticalContactPill(
  allShapes: TracedVectorShape[], rgba: Uint8ClampedArray, w: number, h: number, accentHex: string,
): boolean {
  const shapeHit = allShapes.some((s) => {
    const sw = s.bounds.x1 - s.bounds.x0, sh = s.bounds.y1 - s.bounds.y0;
    return s.role === 'accent' && sw >= 14 && sw <= 52 && sh >= 95 && sh <= 260 &&
      s.bounds.x0 >= 260 && s.bounds.x0 <= 430 && s.bounds.y0 >= 260 && s.bounds.y0 <= 620;
  });
  if (shapeHit) return true;
  const [ar, ag, ab] = parseHexRgb(accentHex);
  const x0 = toPxX(260, w), x1 = toPxX(430, w), y0 = toPxY(260, h), y1 = toPxY(620, h);
  const minH = toPxY(80, h), maxH = toPxY(260, h), minW = Math.max(2, toPxX(10, w)), maxW = toPxX(52, w);
  const colSpan = new Array<number>(x1 - x0 + 1).fill(0);
  for (let x = x0; x <= x1; x++) {
    let bestSpan = 0, runStart = -1, lastHit = -1;
    for (let y = y0; y <= y1; y++) {
      const i = (y * w + x) * 4;
      if (rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, ar, ag, ab) <= 84) {
        if (runStart < 0 || y - lastHit > 14) runStart = y;
        lastHit = y;
        bestSpan = Math.max(bestSpan, lastHit - runStart + 1);
      }
    }
    colSpan[x - x0] = bestSpan;
  }
  let wRun = 0;
  for (let i = 0; i < colSpan.length; i++) {
    if (colSpan[i]! >= minH && colSpan[i]! <= maxH) wRun++;
    else { if (wRun >= minW && wRun <= maxW) return true; wRun = 0; }
  }
  return false;
}

export function detectLanguageStyle(
  rgba: Uint8ClampedArray, w: number, h: number, darkCol?: ContentColumnBox,
): UniversalCloneSpec['languageStyle'] {
  if (!darkCol) return 'rings';
  const x0 = toPxX(Math.max(0, darkCol.x0 - 18), w), x1 = toPxX(Math.min(VIEWBOX_W, darkCol.x1 + 18), w);
  const y0 = toPxY(Math.max(darkCol.yStart, 450), h), y1 = toPxY(1360, h);
  const innerW = Math.max(1, x1 - x0 + 1);
  const isLight = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return pixelMetrics(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!).lum > 0.28;
  };
  const maxRunAt = (y: number) => {
    let run = 0, maxR = 0;
    for (let x = x0; x <= x1; x++) { run = isLight(x, y) ? run + 1 : 0; if (run > maxR) maxR = run; }
    return maxR;
  };
  const hLines: number[] = [];
  for (let y = y0 + 2; y <= y1 - 2; y++) {
    const thinLine = maxRunAt(y - 2) < innerW * 0.42 && maxRunAt(y + 2) < innerW * 0.42;
    if (maxRunAt(y) >= innerW * 0.55 && thinLine && (hLines.length === 0 || y - hLines[hLines.length - 1]! > 3)) hLines.push(y);
  }
  const minGap = toPxY(22, h), maxGap = toPxY(78, h), minColSep = Math.max(6, Math.round(w * 0.025));
  for (let i = 0; i + 1 < hLines.length; i++) {
    const ya = hLines[i]!, yb = hLines[i + 1]!, gap = yb - ya;
    if (gap < minGap || gap > maxGap) continue;
    const walls: number[] = [];
    for (let x = x0; x <= x1; x++) {
      let hits = 0, midDarkSides = 0;
      for (let y = ya; y <= yb; y++) {
        if (isLight(x, y)) hits++;
        if (y > ya + 1 && y < yb - 1 && x - 2 >= x0 && x + 2 <= x1 && !isLight(x - 2, y) && !isLight(x + 2, y)) midDarkSides++;
      }
      if (hits >= gap * 0.72 && midDarkSides >= Math.max(2, (gap - 2) * 0.6) && (walls.length === 0 || x - walls[walls.length - 1]! >= minColSep)) {
        walls.push(x);
      }
    }
    const hasLeft = walls.some((wx) => wx <= x0 + innerW * 0.25);
    const hasRight = walls.some((wx) => wx >= x1 - innerW * 0.25);
    if (walls.length >= 3 && hasLeft && hasRight) return 'boxed-grid';
  }
  return 'rings';
}

export function detectSkillStyle(
  allShapes: TracedVectorShape[], rgba: Uint8ClampedArray, w: number, h: number,
  zones: Pick<UniversalCloneSpec, 'leftCol' | 'rightCol'>, banner?: TracedVectorShape, interlocking?: boolean,
): UniversalCloneSpec['skillStyle'] {
  const chipCount = allShapes.filter((s) => s.bounds.x1 - s.bounds.x0 >= 45 && s.bounds.x1 - s.bounds.x0 <= 165 && s.bounds.y1 - s.bounds.y0 >= 16 && s.bounds.y1 - s.bounds.y0 <= 38 && s.bounds.y0 >= 300).length;
  if (chipCount >= 3) return 'subtle-pills';
  const regions: Array<[number, number, number, number]> = [];
  if (!zones.leftCol.isDark) regions.push([zones.leftCol.x0, zones.leftCol.yStart, zones.leftCol.x1, 1340]);
  if (zones.rightCol && !zones.rightCol.isDark) regions.push([zones.rightCol.x0, zones.rightCol.yStart, zones.rightCol.x1, 1340]);
  if (banner) regions.push([40, 200, 680, banner.bounds.y1]);
  if (interlocking) regions.push([380, 260, 920, 480]);

  const dyMax = Math.max(3, Math.round(h * 0.011)), stepMin = Math.max(10, Math.round(h * 0.022));
  const minHairRun = Math.max(22, Math.round(w * 0.068)), thinThresh = Math.max(2, Math.round(h * 0.0052));
  let knobCount = 0, barCount = 0, lastHairY = -99, hairTracks = 0;
  for (const [vx0, vy0, vx1, vy1] of regions) {
    const x0 = toPxX(vx0, w), x1 = toPxX(vx1, w), y0 = toPxY(vy0, h), y1 = toPxY(vy1, h);
    const minRun = Math.max(12, Math.round(w * 0.045));
    for (let y = y0 + 2; y <= y1 - 2; y++) {
      const bgI = (y * w + x0) * 4, bgOk = pixelMetrics(rgba[bgI]!, rgba[bgI + 1]!, rgba[bgI + 2]!).lum >= 0.80;
      const bgR = bgOk ? rgba[bgI]! : 255, bgG = bgOk ? rgba[bgI + 1]! : 255, bgB = bgOk ? rgba[bgI + 2]! : 255;
      let run = 0, runStart = x0;
      for (let x = x0; x <= x1; x++) {
        const i = (y * w + x) * 4;
        const diff = rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, bgR, bgG, bgB) >= 22;
        if (diff) { if (run === 0) runStart = x; run++; }
        else {
          if (run >= minRun) {
            const mI = (y * w + Math.floor(runStart + run / 2)) * 4;
            const br = rgba[mI]!, bg = rgba[mI + 1]!, bb = rgba[mI + 2]!, barPm = pixelMetrics(br, bg, bb);
            if (!(barPm.lum >= 0.55 && barPm.sat < 0.14)) {
              let maxColH = 1, minColH = 99, thinCols = 0, hairCols = 0, uniform = 0, knobClusters = 0, inKnob = false;
              for (let rx = runStart; rx < runStart + run; rx++) {
                const ri = (y * w + rx) * 4;
                if (rgbD(rgba[ri]!, rgba[ri + 1]!, rgba[ri + 2]!, br, bg, bb) <= 44 || pixelMetrics(rgba[ri]!, rgba[ri + 1]!, rgba[ri + 2]!).sat >= 0.14) uniform++;
                let ch = 1;
                for (let dy = -dyMax; dy <= dyMax; dy++) {
                  if (dy === 0) continue;
                  const ci = (clamp(y + dy, 0, h - 1) * w + rx) * 4, cPm = pixelMetrics(rgba[ci]!, rgba[ci + 1]!, rgba[ci + 2]!);
                  if ((rgbD(rgba[ci]!, rgba[ci + 1]!, rgba[ci + 2]!, bgR, bgG, bgB) >= 56 || cPm.sat >= 0.20) && (rgbD(rgba[ci]!, rgba[ci + 1]!, rgba[ci + 2]!, br, bg, bb) <= 44 || cPm.sat >= 0.14)) ch++;
                }
                if (ch <= Math.max(1, thinThresh - 1)) hairCols++;
                if (ch <= thinThresh) { thinCols++; inKnob = false; } else { if (!inKnob) knobClusters++; inKnob = true; }
                if (ch > maxColH) maxColH = ch;
                if (ch < minColH) minColH = ch;
              }
              if (uniform >= run * 0.80 && thinCols >= run * 0.50 && maxColH - minColH >= 2 && knobClusters >= 1 && knobClusters <= 2) knobCount++;
              else if (run >= minHairRun && barPm.sat >= 0.14 && hairCols >= run * 0.45 && maxColH <= thinThresh && y - lastHairY >= stepMin) { hairTracks++; lastHairY = y; }
              else if (uniform >= run * 0.85 && thinCols < run * 0.25 && maxColH >= thinThresh + 1 && maxColH <= dyMax * 2) barCount++;
            }
          }
          run = 0;
        }
      }
    }
  }
  return knobCount >= 2 || hairTracks >= 3 || (knobCount >= 1 && barCount === 0) ? 'knob-slider' : 'competence-bars';
}
