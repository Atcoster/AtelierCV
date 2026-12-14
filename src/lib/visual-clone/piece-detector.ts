import type { ContentColumnBox, TracedVectorShape, UniversalCloneSpec, UniversalHeaderBox } from '@/types';
import type { UniversalZoneHeadingStyle } from '@/types/universal-clone';
import { pixelMetrics, rgbToHex } from './crop';
import {
  detectEntryBodyStyle, detectHeaderNameStyle, detectLightSidebarDividers,
  detectMainTextUnderline, detectPillInteriorInk, detectSidebarHeadingAlign, measureCapsuleBarWidthPx,
} from './micro-probes';
import {
  detectLanguageStyle, detectSidebarDividerStyle, detectSkillStyle, detectVerticalContactPill,
  parseHexRgb, rgbD, toPxX, toPxY,
} from './piece-pixel-probes';
import { VIEWBOX_H } from './resample';

export type DetectedPiecesResult = Pick<
  UniversalCloneSpec,
  | 'headerBandHex' | 'summaryHeadingStyle' | 'mainHeadingStyle' | 'sidebarHeadingStyle'
  | 'sidebarHeadingAlign' | 'headingColorRole' | 'pillInk' | 'contactLayout' | 'contactStripHex'
  | 'sidebarDividerStyle' | 'sidebarDividerColorRole' | 'interlockingCards' | 'languageStyle'
  | 'headingStyle' | 'timelineStyle' | 'timelineBarWidthPx' | 'entryBodyStyle' | 'skillStyle'
> & { headerAlign?: UniversalHeaderBox['align']; headerNameStyle?: UniversalHeaderBox['nameStyle'] };

function detectHeaderBand(allShapes: TracedVectorShape[], ink: Uint8Array, w: number, h: number, headerBox: UniversalHeaderBox) {
  const band = allShapes.find((s) => {
    const sw = s.bounds.x1 - s.bounds.x0, sh = s.bounds.y1 - s.bounds.y0;
    return s.role === 'surface' && sw >= 380 && sh >= 70 && sh <= 240 && s.bounds.y0 >= 30 && s.bounds.y0 <= 220 &&
      s.bounds.y1 >= headerBox.y0 && s.bounds.y0 <= headerBox.y1 && s.bounds.x1 >= headerBox.x0 && s.bounds.x0 <= headerBox.x1;
  });
  if (!band || headerBox.placement === 'sidebar-top') return {};
  const bx0 = toPxX(band.bounds.x0, w), bx1 = toPxX(band.bounds.x1, w);
  const by0 = toPxY(band.bounds.y0, h), by1 = toPxY(band.bounds.y1, h);
  let minX = bx1, maxX = bx0;
  for (let y = by0; y <= by1; y++) {
    for (let x = bx0; x <= bx1; x++) if (ink[y * w + x]) { if (x < minX) minX = x; if (x > maxX) maxX = x; }
  }
  const bw = Math.max(1, bx1 - bx0);
  const centered = minX < maxX && Math.abs((minX + maxX) / 2 - (bx0 + bx1) / 2) <= bw * 0.16 && minX - bx0 >= bw * 0.06 && bx1 - maxX >= bw * 0.06;
  return { headerBandHex: band.extractedHex, headerAlign: centered ? ('center' as const) : undefined };
}

function detectBannerStripHex(
  allShapes: TracedVectorShape[], rgba: Uint8ClampedArray, w: number, h: number, banner?: TracedVectorShape,
): string | undefined {
  const shapeHit = allShapes.find((s) => s !== banner && s.bounds.x1 - s.bounds.x0 >= 820 && s.bounds.y1 - s.bounds.y0 >= 34 && s.bounds.y1 - s.bounds.y0 <= 95 && s.bounds.y0 >= 220 && s.bounds.y0 <= 560);
  if (shapeHit) return shapeHit.extractedHex;
  if (!banner) return undefined;
  const yMin = toPxY(Math.max(200, banner.bounds.y1 - 95), h), yMax = toPxY(Math.min(620, banner.bounds.y1 + 95), h);
  const x0 = Math.floor(w * 0.14), x1 = Math.floor(w * 0.86);
  const rows: Array<{ y: number; r: number; g: number; b: number }> = [];
  for (let y = yMin; y <= yMax; y++) {
    const mid = (y * w + Math.floor(w * 0.5)) * 4;
    const mr = rgba[mid]!, mg = rgba[mid + 1]!, mb = rgba[mid + 2]!;
    let hits = 0, tot = 0, sR = 0, sG = 0, sB = 0;
    for (let x = x0; x <= x1; x += 3) {
      const i = (y * w + x) * 4;
      tot++;
      if (rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, mr, mg, mb) <= 26) { hits++; sR += rgba[i]!; sG += rgba[i + 1]!; sB += rgba[i + 2]!; }
    }
    if (tot > 0 && hits / tot >= 0.72) {
      const r = sR / hits, g = sG / hits, b = sB / hits;
      if (pixelMetrics(r, g, b).lum < 0.89) rows.push({ y, r, g, b });
    }
  }
  let bestRun: typeof rows = [], curRun: typeof rows = [];
  for (const row of rows) {
    const prev = curRun[curRun.length - 1];
    if (prev && row.y - prev.y <= 2 && rgbD(prev.r, prev.g, prev.b, row.r, row.g, row.b) <= 24) curRun.push(row);
    else { if (curRun.length > bestRun.length) bestRun = curRun; curRun = [row]; }
  }
  if (curRun.length > bestRun.length) bestRun = curRun;
  if (bestRun.length < 3) return undefined;
  const vbH = ((bestRun[bestRun.length - 1]!.y - bestRun[0]!.y + 1) / h) * VIEWBOX_H;
  if (vbH < 34 || vbH > 95) return undefined;
  const m = bestRun[Math.floor(bestRun.length / 2)]!;
  return rgbToHex(m.r, m.g, m.b);
}

function detectVerticalCapsuleBars(
  allShapes: TracedVectorShape[], rgba: Uint8ClampedArray, w: number, h: number, primaryHex: string, accentHex: string, topBanner?: TracedVectorShape,
): boolean {
  if (allShapes.some((s) => (s.role === 'primary' || s.role === 'accent') && s.bounds.x1 - s.bounds.x0 >= 10 && s.bounds.x1 - s.bounds.x0 <= 42 && s.bounds.y1 - s.bounds.y0 >= 68 && s.bounds.x0 >= 120 && s.bounds.x1 <= 880 && s.bounds.y0 >= 420)) return true;
  const [pr, pg, pb] = parseHexRgb(primaryHex), [ar, ag, ab] = parseHexRgb(accentHex);
  const x0 = toPxX(120, w), x1 = toPxX(880, w), y0 = toPxY(topBanner ? Math.max(420, topBanner.bounds.y1 + 20) : 420, h), y1 = toPxY(1360, h);
  const minH = toPxY(68, h), minW = Math.max(3, toPxX(10, w)), maxW = toPxX(42, w);
  const len = x1 - x0 + 1;
  const spans = new Int32Array(len), yStarts = new Int32Array(len), yEnds = new Int32Array(len);
  for (let x = x0; x <= x1; x++) {
    let best = 0, start = -1, last = -1, bS = 0, bE = 0;
    for (let y = y0; y <= y1; y++) {
      const i = (y * w + x) * 4;
      if (rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, pr, pg, pb) <= 64 || rgbD(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!, ar, ag, ab) <= 64) {
        if (start < 0 || y - last > 5) start = y;
        last = y;
        if (last - start + 1 > best) { best = last - start + 1; bS = start; bE = last; }
      }
    }
    spans[x - x0] = best; yStarts[x - x0] = bS; yEnds[x - x0] = bE;
  }
  let run = 0;
  for (let i = 0; i <= len; i++) {
    if (i < len && spans[i]! >= minH) run++;
    else {
      if (run >= minW && run <= maxW) {
        const lx = Math.max(0, x0 + i - run - 3), rx = Math.min(w - 1, x0 + i + 2), mid = i - Math.ceil(run / 2);
        let lightSide = 0, tot = 0;
        for (let y = yStarts[mid]!; y <= yEnds[mid]!; y++) {
          const li = (y * w + lx) * 4, ri = (y * w + rx) * 4;
          if (pixelMetrics(rgba[li]!, rgba[li + 1]!, rgba[li + 2]!).lum > 0.76 && pixelMetrics(rgba[ri]!, rgba[ri + 1]!, rgba[ri + 2]!).lum > 0.76) lightSide++;
          tot++;
        }
        if (tot > 0 && lightSide / tot >= 0.65) return true;
      }
      run = 0;
    }
  }
  return false;
}

/** Detects per-zone headings, contact layouts, interlocking cards, dividers, timelines, skills, and language styles. */
export function detectUniversalPieces(params: {
  allShapes: TracedVectorShape[]; rgba: Uint8ClampedArray; ink: Uint8Array; w: number; h: number;
  headerBox: UniversalHeaderBox; columns: 1 | 2; leftCol: ContentColumnBox; rightCol?: ContentColumnBox;
  palette: UniversalCloneSpec['palette'];
}): DetectedPiecesResult {
  const { allShapes, rgba, ink, w, h, headerBox, columns, leftCol, rightCol, palette } = params;
  const topBanner = allShapes.find((s) => s.bounds.y0 <= 40 && s.bounds.x0 <= 40 && s.bounds.x1 >= 850 && s.bounds.y1 >= 260 && s.bounds.y1 <= 560);
  const { headerBandHex, headerAlign } = detectHeaderBand(allShapes, ink, w, h, headerBox);
  const headerNameStyle = detectHeaderNameStyle(rgba, w, h, headerBox, palette);

  const blockHit = (role: 'primary' | 'accent') => allShapes.some((s) => s !== topBanner && s.role === role && s.bounds.y0 >= 160 && s.bounds.y0 <= 620 && s.bounds.x1 - s.bounds.x0 >= 360 && s.bounds.y1 - s.bounds.y0 >= 110 && s.bounds.y1 - s.bounds.y0 <= 260);
  const hasMidRail = allShapes.some((s) => (s.role === 'primary' || s.role === 'accent') && s.bounds.y0 >= 340 && s.bounds.y1 - s.bounds.y0 >= 400);
  const interlockingCards = blockHit('primary') && blockHit('accent') && hasMidRail;

  const hasVertContactPill = !interlockingCards && detectVerticalContactPill(allShapes, rgba, w, h, palette.accent);
  const contactStripHex = hasVertContactPill ? undefined : detectBannerStripHex(allShapes, rgba, w, h, topBanner);
  const contactLayout: UniversalCloneSpec['contactLayout'] = hasVertContactPill ? 'right-vertical-pill' : contactStripHex ? 'banner-strip' : 'standard';

  const mainCol = rightCol && !rightCol.isDark ? rightCol : leftCol;
  const hasUpperPill = allShapes.some((s) => s.role === 'accent' && s.bounds.x1 - s.bounds.x0 >= 110 && s.bounds.x1 - s.bounds.x0 <= 340 && s.bounds.y1 - s.bounds.y0 >= 22 && s.bounds.y1 - s.bounds.y0 <= 64 && s.bounds.y0 >= 160 && s.bounds.y0 <= 360 && s.bounds.x0 >= mainCol.x0 - 40 && s.bounds.x1 <= mainCol.x1 + 40);
  const hasSolidBars = allShapes.some((s) => (s.role === 'primary' || s.role === 'accent') && s.bounds.x1 - s.bounds.x0 >= 260 && s.bounds.y1 - s.bounds.y0 >= 28 && s.bounds.y1 - s.bounds.y0 <= 72 && s.bounds.y0 > 340);
  const darkCol = leftCol.isDark ? leftCol : rightCol?.isDark ? rightCol : undefined;
  const lightDiv = darkCol ? null : detectLightSidebarDividers(rgba, w, h, leftCol, rightCol, palette);
  const sidebarDividerStyle = darkCol ? detectSidebarDividerStyle(rgba, w, h, darkCol) : lightDiv?.sidebarDividerStyle ?? 'none';
  const sidebarDividerColorRole = lightDiv?.sidebarDividerColorRole;
  const { sidebarHeadingAlign, isCenteredClean } = detectSidebarHeadingAlign(rgba, w, h, ink, leftCol, rightCol);

  let summaryHeadingStyle: UniversalZoneHeadingStyle = 'underline', mainHeadingStyle: UniversalZoneHeadingStyle = 'underline', sidebarHeadingStyle: UniversalZoneHeadingStyle = 'underline';
  let headingColorRole: UniversalCloneSpec['headingColorRole'] = 'primary', headingStyle: UniversalCloneSpec['headingStyle'] = 'underline';
  if (interlockingCards) {
    summaryHeadingStyle = mainHeadingStyle = sidebarHeadingStyle = 'interlocking-card'; headingStyle = 'clean';
  } else if (hasUpperPill) {
    summaryHeadingStyle = 'pill'; mainHeadingStyle = 'accent-underline';
    sidebarHeadingStyle = leftCol.isDark ? 'dashed-dark' : 'accent-underline';
    headingColorRole = 'accent'; headingStyle = 'pill';
  } else if (hasSolidBars) {
    summaryHeadingStyle = mainHeadingStyle = sidebarHeadingStyle = 'solid-bar'; headingStyle = 'solid-bar';
  } else if (darkCol) {
    summaryHeadingStyle = mainHeadingStyle = 'clean'; sidebarHeadingStyle = 'dashed-dark'; headingStyle = 'clean';
  }
  if (!interlockingCards && !hasSolidBars && detectMainTextUnderline(rgba, w, h, mainCol, palette)) {
    mainHeadingStyle = 'accent-text-underline'; headingColorRole = 'accent';
  }
  if (!interlockingCards && !hasSolidBars && !darkCol && isCenteredClean) sidebarHeadingStyle = 'centered-clean';

  const pillInk = hasUpperPill ? detectPillInteriorInk(rgba, w, h, allShapes) : 'auto';
  const hasCapsules = detectVerticalCapsuleBars(allShapes, rgba, w, h, palette.primary, palette.accent, topBanner);
  const timelineStyle: UniversalCloneSpec['timelineStyle'] = hasCapsules ? 'capsule-bar' : columns === 2 ? 'dots' : 'none';
  const timelineBarWidthPx = hasCapsules ? measureCapsuleBarWidthPx(allShapes, rgba, w, h, palette.primary, palette.accent) : undefined;
  const entryBodyStyle = detectEntryBodyStyle(rgba, w, h, mainCol);
  const skillStyle = detectSkillStyle(allShapes, rgba, w, h, { leftCol, rightCol }, topBanner, interlockingCards);
  const languageStyle = detectLanguageStyle(rgba, w, h, darkCol);

  return {
    ...(headerBandHex ? { headerBandHex } : {}), ...(headerAlign ? { headerAlign } : {}), headerNameStyle,
    summaryHeadingStyle, mainHeadingStyle, sidebarHeadingStyle, sidebarHeadingAlign, headingColorRole, pillInk, headingStyle,
    contactLayout, ...(contactStripHex ? { contactStripHex } : {}),
    sidebarDividerStyle, ...(sidebarDividerColorRole ? { sidebarDividerColorRole } : {}),
    interlockingCards, languageStyle, timelineStyle, ...(timelineBarWidthPx !== undefined ? { timelineBarWidthPx } : {}),
    entryBodyStyle, skillStyle,
  };
}
