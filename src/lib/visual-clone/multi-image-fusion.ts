import type { UniversalCloneSpec } from '@/types';
import { ensureReadableColor, relativeLuminance, sanitizeHexColor } from '@/lib/ai/template-gen/sanitize';
import type { ReferenceVisualHints } from '@/lib/ai/template-variations';

export interface FusionSourceMap {
  layoutIdx: number;
  paletteIdx: number;
  widgetsIdx: number;
  photoIdx: number;
  sourceCount: number;
}

export interface MultiImageFusionResult {
  hints: ReferenceVisualHints;
  sources: FusionSourceMap;
}

function rgbDist(a: string, b: string): number {
  const pa = Number.parseInt(a.slice(1), 16), pb = Number.parseInt(b.slice(1), 16);
  return Math.hypot(((pa >> 16) & 255) - ((pb >> 16) & 255), ((pa >> 8) & 255) - ((pb >> 8) & 255), (pa & 255) - (pb & 255));
}

function hexChroma(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
}

function darkenHex(hex: string, factor = 0.55): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (shift: number) => Math.max(8, Math.min(255, Math.round(((n >> shift) & 255) * factor))).toString(16).padStart(2, '0');
  return `#${ch(16)}${ch(8)}${ch(0)}`.toUpperCase();
}

export function scoreReferenceLayoutRichness(hints: ReferenceVisualHints): number {
  const u = hints.universalClone;
  let score = u ? 20 : 0;
  const shapes = u?.shapes ?? [];
  score += Math.min(5, shapes.length) * 6;
  if (shapes.some((s) => /[CQ]/i.test(s.d))) score += 10;
  if (hints.hasDarkSidebar || u?.leftCol.isDark || u?.rightCol?.isDark) score += 6;
  if (u?.headerBandHex || hints.hasTopBanner) score += 5;
  if (u?.interlockingCards || hints.hasInterlockingArchLayout) score += 6;
  const cols = u?.columns ?? (hints.sidebarPosition && hints.sidebarPosition !== 'none' ? 2 : 1);
  if (cols === 2) score += 4;
  if (u?.photoSlot || hints.hasPhoto) score += 4;
  return score;
}

function extractPalettePair(hints: ReferenceVisualHints): { primary: string; accent: string } {
  const u = hints.universalClone;
  if (u) return { primary: u.palette.primary.toUpperCase(), accent: u.palette.accent.toUpperCase() };
  const primary = sanitizeHexColor(hints.sidebarBgHex ?? hints.primaryHex, '#1B4332');
  const accent = sanitizeHexColor(hints.accentCardHex ?? hints.topBannerHex ?? hints.accentHex ?? hints.primaryHex, primary);
  return { primary, accent };
}

export function scorePaletteRichness(hints: ReferenceVisualHints): number {
  const { primary, accent } = extractPalettePair(hints);
  return Math.round((hexChroma(primary) + hexChroma(accent) * 1.4) * 30 + rgbDist(primary, accent) / 10);
}

function resolveFusedPalette(hintsList: ReferenceVisualHints[], layoutHints: ReferenceVisualHints, paletteIdx: number) {
  const layoutPair = extractPalettePair(layoutHints);
  const background = layoutHints.universalClone?.palette.background ?? (layoutHints.isDarkCanvas ? '#111827' : '#FFFFFF');
  const donor = extractPalettePair(hintsList[paletteIdx]!);
  const fusedPrimary = ensureReadableColor(donor.primary, background, 3.2, layoutPair.primary);
  let fusedAccent = donor.accent;
  if (rgbDist(fusedPrimary, fusedAccent) < 42 || hexChroma(fusedAccent) < 0.04) {
    const alt = hintsList.map((h) => extractPalettePair(h).accent).find((c) => rgbDist(fusedPrimary, c) >= 48 && hexChroma(c) >= 0.08);
    if (alt) fusedAccent = alt;
  }
  const origSurface = layoutHints.universalClone?.palette.surface ?? (layoutHints.hasDarkSidebar ? layoutPair.primary : '#F8FAFC');
  const origLum = relativeLuminance(origSurface);
  const fusedSurface = origLum < 0.35
    ? (relativeLuminance(fusedPrimary) < 0.35 ? fusedPrimary : darkenHex(fusedPrimary, 0.52))
    : origLum < 0.82
      ? (relativeLuminance(fusedAccent) >= 0.2 && relativeLuminance(fusedAccent) < 0.82 ? fusedAccent : origSurface)
      : origSurface;
  return { background, surface: fusedSurface, primary: fusedPrimary, accent: fusedAccent };
}

function pickHighestRank<T extends string>(values: Array<T | undefined>, ranks: Record<string, number>, fallback: T): T {
  let best = fallback;
  let bestScore = ranks[fallback] ?? 0;
  for (const v of values) {
    if (!v) continue;
    const score = ranks[v] ?? 0;
    if (score > bestScore) { best = v; bestScore = score; }
  }
  return best;
}

function mergeFusedUniversalClone(
  hintsList: ReferenceVisualHints[],
  layoutHints: ReferenceVisualHints,
  sources: FusionSourceMap,
  variationSeed: number,
  palette: { background: string; surface: string; primary: string; accent: string },
): UniversalCloneSpec | undefined {
  const u = layoutHints.universalClone;
  if (!u) return undefined;
  const order = variationSeed === 0
    ? hintsList.map((_, i) => i)
    : [sources.widgetsIdx, sources.paletteIdx, sources.layoutIdx, ...hintsList.map((_, i) => i)];
  const univs = order.map((i) => hintsList[i]?.universalClone).filter((x): x is UniversalCloneSpec => Boolean(x));
  const chooseWidget = <T extends string>(vals: Array<T | undefined>, ranks: Record<string, number>, fb: T): T =>
    variationSeed > 0 ? (vals[0] ?? pickHighestRank(vals, ranks, fb)) : pickHighestRank(vals, ranks, fb);

  const skillStyle = chooseWidget(univs.map((x) => x.skillStyle), { 'knob-slider': 4, 'subtle-pills': 3, 'dot-meter': 2, 'competence-bars': 1 }, u.skillStyle);
  const timelineStyle = chooseWidget(univs.map((x) => x.timelineStyle), { 'capsule-bar': 3, dots: 2, none: 1 }, u.timelineStyle);
  const languageStyle = chooseWidget(univs.map((x) => x.languageStyle), { 'boxed-grid': 3, rings: 2, bars: 1 }, u.languageStyle);
  const nameStyle = pickHighestRank(
    univs.map((x) => x.headerBox.nameStyle),
    { 'two-tone-accent': 3, 'weight-contrast': 2, solid: 1 },
    u.headerBox.nameStyle ?? 'weight-contrast',
  );
  const headingStyle = chooseWidget(univs.map((x) => x.headingStyle), { pill: 4, 'solid-bar': 3, underline: 2, clean: 1 }, u.headingStyle);
  const zoneRanks = { 'interlocking-card': 5, pill: 4, 'solid-bar': 3, 'accent-text-underline': 3, 'accent-underline': 2, underline: 2, 'dashed-dark': 2, 'centered-clean': 1, clean: 0 };
  const pickedZone = pickHighestRank(univs.map((x) => x.mainHeadingStyle ?? x.summaryHeadingStyle), zoneRanks, u.mainHeadingStyle ?? u.headingStyle);
  const headerBandHex = u.headerBandHex
    ? (relativeLuminance(u.headerBandHex) >= 0.82 ? u.headerBandHex : relativeLuminance(u.headerBandHex) < 0.35 ? palette.surface : palette.accent)
    : undefined;
  const ringStyle = u.photoSlot
    ? pickHighestRank(univs.map((x) => x.photoSlot?.ringStyle), { halo: 3, shadow: 2, none: 1 }, u.photoSlot.ringStyle ?? 'shadow')
    : undefined;
  const donorFrame = hintsList[sources.photoIdx]?.universalClone?.photoSlot?.frame;

  return {
    ...u,
    palette,
    headerBandHex,
    contactStripHex: u.contactStripHex ? palette.accent : undefined,
    headerBox: { ...u.headerBox, nameStyle, twoToneName: nameStyle !== 'solid' },
    headingStyle,
    summaryHeadingStyle: u.interlockingCards ? u.summaryHeadingStyle : pickedZone,
    mainHeadingStyle: u.interlockingCards ? u.mainHeadingStyle : pickedZone,
    pillInk: relativeLuminance(palette.accent) > 0.55 ? 'dark' : 'white',
    sidebarDividerStyle: pickHighestRank(univs.map((x) => x.sidebarDividerStyle), { dashed: 3, solid: 2, none: 1 }, u.sidebarDividerStyle),
    timelineStyle,
    timelineBarWidthPx: timelineStyle === 'capsule-bar' ? (univs.find((x) => x.timelineBarWidthPx)?.timelineBarWidthPx ?? u.timelineBarWidthPx ?? 12) : u.timelineBarWidthPx,
    languageStyle,
    skillStyle,
    photoSlot: u.photoSlot
      ? {
          ...u.photoSlot,
          frame: u.photoSlot.frame === 'square' && donorFrame ? donorFrame : u.photoSlot.frame,
          ringStyle,
          borderHex: u.photoSlot.borderHex && relativeLuminance(u.photoSlot.borderHex) >= 0.88 ? u.photoSlot.borderHex : palette.accent,
          haloHex: ringStyle === 'halo' ? palette.accent : u.photoSlot.haloHex,
        }
      : undefined,
  };
}

/** Combines 2-4 uploaded CV reference scans into one cohesive fused design spec (1-image stays exact 1:1). */
export function fuseReferenceVisualHints(hintsList: ReferenceVisualHints[], variationSeed = 0): MultiImageFusionResult {
  if (hintsList.length === 0) return { hints: {}, sources: { layoutIdx: 0, paletteIdx: 0, widgetsIdx: 0, photoIdx: 0, sourceCount: 0 } };
  if (hintsList.length === 1) return { hints: structuredClone(hintsList[0]!), sources: { layoutIdx: 0, paletteIdx: 0, widgetsIdx: 0, photoIdx: 0, sourceCount: 1 } };

  const n = hintsList.length;
  const byLayout = hintsList.map((h, i) => ({ i, s: scoreReferenceLayoutRichness(h) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.i);
  const byPalette = hintsList.map((h, i) => ({ i, s: scorePaletteRichness(h) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.i);

  const layoutIdx = variationSeed === 0 ? byLayout[0]! : byLayout[variationSeed % n]!;
  let paletteIdx = variationSeed === 0
    ? (byPalette.find((i) => i !== layoutIdx) ?? byPalette[0]!)
    : byPalette[(variationSeed + 1 + Math.floor(variationSeed / n)) % n]!;
  if (paletteIdx === layoutIdx && variationSeed < n * (n - 1)) {
    paletteIdx = byPalette.find((i) => i !== layoutIdx) ?? paletteIdx;
  }
  const widgetsIdx = variationSeed === 0 ? paletteIdx : (layoutIdx + 1 + Math.floor(variationSeed / n)) % n;
  const photoIdx = hintsList[layoutIdx]?.universalClone?.photoSlot
    ? layoutIdx
    : Math.max(0, hintsList.findIndex((h) => Boolean(h.universalClone?.photoSlot || h.hasPhoto)));

  const sources: FusionSourceMap = { layoutIdx, paletteIdx, widgetsIdx, photoIdx, sourceCount: n };
  const layoutHints = hintsList[layoutIdx]!;
  const palette = resolveFusedPalette(hintsList, layoutHints, paletteIdx);
  const fusedUniv = mergeFusedUniversalClone(hintsList, layoutHints, sources, variationSeed, palette);

  const hints: ReferenceVisualHints = {
    ...structuredClone(layoutHints),
    primaryHex: palette.primary,
    accentHex: palette.accent,
    sidebarBgHex: relativeLuminance(palette.surface) < 0.35 ? palette.surface : layoutHints.sidebarBgHex,
    topBannerHex: layoutHints.topBannerHex ? palette.accent : undefined,
    accentCardHex: layoutHints.accentCardHex ? palette.accent : undefined,
    contactStripHex: layoutHints.contactStripHex ? palette.accent : undefined,
    photoFrame: fusedUniv?.photoSlot?.frame ?? layoutHints.photoFrame,
    universalClone: fusedUniv,
    fusionSourceCount: n,
  };
  return { hints, sources };
}
