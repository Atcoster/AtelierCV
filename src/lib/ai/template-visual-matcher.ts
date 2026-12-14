import {
  applyPaletteToDesignColors, getTemplateById, getTemplateVariantStyle,
  isDarkBackgroundColor, TEMPLATES, type CVColorPalettePreset,
} from '@/lib/templates';
import {
  isBannerSplitCloneHints, ReferenceVisualHintsSchema, resolveBannerSplitPalette, type ReferenceVisualHints,
} from './template-clone-layout';

export { ReferenceVisualHintsSchema, type ReferenceVisualHints };
export type VisualCloneMode = 'exact-clone' | 'same-shape-fresh-palette' | 'same-colors-fresh-layout';

export const CURATED_RAIL_PALETTES = [
  { label: 'Forest Sand', primary: '#12372A', accent: '#C89B63' }, { label: 'Burgundy Champagne', primary: '#3B1829', accent: '#C9A46A' },
  { label: 'Charcoal Terracotta', primary: '#1E242B', accent: '#C96A4B' }, { label: 'Midnight Gold', primary: '#1B224B', accent: '#D49B38' },
  { label: 'Slate Teal', primary: '#1A2E35', accent: '#3E8E9E' }, { label: 'Espresso Ochre', primary: '#2D1F18', accent: '#C48A47' },
  { label: 'Obsidian Emerald', primary: '#15221E', accent: '#2E8B6E' }, { label: 'Plum Bronze', primary: '#2D1B36', accent: '#B87D56' },
] as const;

export const CURATED_CLONE_FONTS: ReadonlyArray<[string, string]> = [
  ['Fraunces', 'Manrope'], ['Syne', 'Outfit'],
  ['Bricolage Grotesque', 'Inter'], ['Cormorant Garamond', 'Plus Jakarta Sans'],
  ['Bodoni Moda', 'Work Sans'], ['Sora', 'Figtree'],
];

export const PREMIUM_CLONE_LAYOUT_POOL = [
  'premium-baxter-rail', 'premium-bronze-cards', 'premium-horizon-ribbon',
  'premium-facet-rings', 'premium-sapphire-executive', 'premium-aurelia-split',
] as const;

export function isUniversalCloneHints(visualHints?: ReferenceVisualHints): boolean {
  return Boolean(visualHints?.universalClone);
}

export function isInterlockingArchCloneHints(visualHints?: ReferenceVisualHints): boolean {
  if (isUniversalCloneHints(visualHints)) return false;
  return Boolean(
    visualHints?.hasInterlockingArchLayout ||
      (visualHints?.sidebarStartsMidPage && (visualHints?.hasAccentSkillsBlock || visualHints?.hasTopRightPhoto)),
  );
}

export function isBaxterRailCloneHints(visualHints?: ReferenceVisualHints): boolean {
  if (isUniversalCloneHints(visualHints)) return false;
  return Boolean(
    visualHints?.hasBaxterRailLayout &&
      !isInterlockingArchCloneHints(visualHints) &&
      !isBannerSplitCloneHints(visualHints),
  );
}

export function isDiagonalCloneHints(visualHints?: ReferenceVisualHints): boolean {
  if (isUniversalCloneHints(visualHints) || isInterlockingArchCloneHints(visualHints) || isBannerSplitCloneHints(visualHints) || isBaxterRailCloneHints(visualHints)) {
    return false;
  }
  if (visualHints?.hasTopBanner || visualHints?.sidebarPosition === 'right') return false;
  return Boolean(visualHints?.hasDiagonalCrown || visualHints?.hasSidebarBottomBand);
}

export function resolveVisualCloneMode(visualHints?: ReferenceVisualHints, variationSeed = 0): VisualCloneMode {
  if (!visualHints || variationSeed <= 0 || isDiagonalCloneHints(visualHints)) return 'exact-clone';
  if ((visualHints.fusionSourceCount ?? 0) >= 2 && variationSeed < visualHints.fusionSourceCount! * 2) return 'exact-clone';
  return 'same-shape-fresh-palette';
}

function approxLum(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

export function pickVividAccentHex(visualHints: ReferenceVisualHints, railHex: string, fallback: string): string {
  const card = visualHints.accentCardHex?.toUpperCase();
  const p = visualHints.primaryHex?.toUpperCase(), a = visualHints.accentHex?.toUpperCase(), rail = railHex.toUpperCase();
  if (card && card !== rail) return card;
  if (p && p !== rail) return p;
  if (a && a !== rail) return a;
  return card ?? p ?? a ?? fallback;
}

export function resolveArchCloneSidebarPercent(visualHints?: ReferenceVisualHints): number {
  return Math.max(34, Math.min(44, Math.round(visualHints?.sidebarWidthPercent ?? 40)));
}

export function resolveArchClonePalette(visualHints?: ReferenceVisualHints): { primary: string; accent: string } {
  const primary = visualHints?.sidebarBgHex?.toUpperCase() ??
    (visualHints?.primaryHex && approxLum(visualHints.primaryHex) < 0.45 ? visualHints.primaryHex.toUpperCase() : '#0C3354');
  const rawAccent = (visualHints?.accentCardHex ?? visualHints?.accentHex)?.toUpperCase() ??
    (visualHints?.primaryHex && visualHints.primaryHex.toUpperCase() !== primary ? visualHints.primaryHex.toUpperCase() : undefined);
  return { primary, accent: rawAccent && rawAccent !== primary ? rawAccent : '#B57C4E' };
}

export function pickCuratedRailPalette(visualHints: ReferenceVisualHints | undefined, variationSeed: number) {
  const step = Math.max(0, variationSeed - 1);
  const extracted = resolveArchClonePalette(visualHints).primary;
  const candidate = CURATED_RAIL_PALETTES[step % CURATED_RAIL_PALETTES.length]!;
  return candidate.primary === extracted ? CURATED_RAIL_PALETTES[(step + 1) % CURATED_RAIL_PALETTES.length]! : candidate;
}

export function pickCloneLayoutTemplateId(
  visualHints: ReferenceVisualHints, variationSeed: number,
  excludeSet: ReadonlySet<string>, templateIdSet: ReadonlySet<string>,
): string {
  const step = Math.max(0, Math.floor((variationSeed - 2) / 2));
  if (visualHints.isDarkCanvas) {
    const darkPool = scoreTemplatesByVisualHints(visualHints).filter((id) => templateIdSet.has(id));
    const unseen = darkPool.filter((id) => !excludeSet.has(id));
    const list = unseen.length > 0 ? unseen : darkPool;
    return list[step % Math.max(1, list.length)] ?? 'premium-noir-bento';
  }
  const pool = PREMIUM_CLONE_LAYOUT_POOL.filter((id) => templateIdSet.has(id));
  const preferred = pool[step % pool.length]!;
  return !excludeSet.has(preferred) ? preferred : pool.find((id) => !excludeSet.has(id)) ?? preferred;
}

export function scoreTemplatesByVisualHints(visualHints: ReferenceVisualHints): string[] {
  if (isUniversalCloneHints(visualHints)) return ['premium-baxter-rail'];
  if (isInterlockingArchCloneHints(visualHints)) return ['premium-maritime-arch'];
  if (isBannerSplitCloneHints(visualHints)) {
    return visualHints.sidebarPosition === 'left' ? ['premium-baxter-rail'] : ['premium-horizon-ribbon'];
  }
  if (isBaxterRailCloneHints(visualHints)) return ['premium-baxter-rail'];
  if (isDiagonalCloneHints(visualHints)) return ['premium-aurelia-split'];
  const scored = TEMPLATES.map((tpl) => {
    let score = 0;
    const bgDark = isDarkBackgroundColor(tpl.defaultDesign.colors.background);
    const variant = getTemplateVariantStyle(tpl.id);
    const tplDarkSidebar = variant.sidebarStyle === 'full-bleed-dark' || tpl.defaultDesign.layout.sidebarStyle === 'full-bleed-dark';
    if (visualHints.isDarkCanvas !== undefined) score += visualHints.isDarkCanvas === bgDark ? 8 : -8;
    if (visualHints.sidebarPosition === 'none') score += tpl.defaultDesign.layout.columns === 1 ? 10 : -8;
    else if (visualHints.sidebarPosition) {
      score += tpl.defaultDesign.layout.columns === 2 && tpl.defaultDesign.layout.sidebarPosition === visualHints.sidebarPosition ? 10 : -8;
    }
    if (visualHints.hasDarkSidebar !== undefined) score += visualHints.hasDarkSidebar === tplDarkSidebar ? 10 : -6;
    if (visualHints.hasHeaderInSidebar) score += tpl.defaultDesign.layout.headerPosition === 'sidebar-top' ? 5 : -2;
    if (visualHints.hasPhoto) score += tpl.supportsPhoto ? 3 : -2;
    if (visualHints.hasTopBanner) score += variant.headerStyle === 'full-bleed-banner' || variant.headerStyle === 'two-tone-banner' ? 5 : 0;
    return { id: tpl.id, score };
  }).sort((a, b) => b.score - a.score);
  const topScore = scored[0]?.score ?? 0;
  const faithful = scored.filter((entry) => entry.score >= topScore - 4).slice(0, 4);
  return (faithful.length > 0 ? faithful : scored.slice(0, 2)).map((entry) => entry.id);
}

export function buildColorsWithVisualHints(
  baseColors: ReturnType<typeof getTemplateById>['defaultDesign']['colors'],
  preset: CVColorPalettePreset,
  visualHints?: ReferenceVisualHints,
  variationSeed = 0,
) {
  const cloneMode = resolveVisualCloneMode(visualHints, variationSeed);
  const isDark = visualHints?.isDarkCanvas ?? isDarkBackgroundColor(baseColors.background);
  const univ = visualHints?.universalClone;
  if (univ) {
    if (cloneMode === 'same-shape-fresh-palette') {
      const picked = pickCuratedRailPalette(visualHints, variationSeed);
      const surfLum = approxLum(univ.palette.surface);
      const nextSurface = isDark ? picked.primary : surfLum < 0.35 ? picked.primary : surfLum < 0.8 ? picked.accent : univ.palette.surface;
      return { ...baseColors, background: univ.palette.background, surface: nextSurface, primary: picked.primary, headings: isDark ? '#F8FAFC' : picked.primary, body: isDark ? '#E2E8F0' : '#334155', accent: picked.accent };
    }
    return {
      ...baseColors, background: univ.palette.background, surface: univ.palette.surface,
      primary: univ.palette.primary, accent: univ.palette.accent,
      headings: isDark ? '#F8FAFC' : univ.palette.primary, body: isDark ? '#E2E8F0' : '#2B2E34',
    };
  }
  if (cloneMode === 'same-shape-fresh-palette' && visualHints) {
    const picked = pickCuratedRailPalette(visualHints, variationSeed);
    if (isDark) return { ...baseColors, primary: picked.accent, accent: picked.accent };
    const keepSurfaceLight = isBaxterRailCloneHints(visualHints) && !isDarkBackgroundColor(baseColors.surface);
    const darkRail = isInterlockingArchCloneHints(visualHints) || isBannerSplitCloneHints(visualHints) || Boolean(visualHints.hasDarkSidebar) || isDarkBackgroundColor(baseColors.surface);
    return { ...baseColors, background: '#FFFFFF', surface: keepSurfaceLight ? baseColors.surface : darkRail ? picked.primary : baseColors.surface, primary: picked.primary, headings: picked.primary, body: '#334155', accent: picked.accent };
  }
  const keepBaseLightSurface = cloneMode === 'same-colors-fresh-layout' && !isDarkBackgroundColor(baseColors.surface);
  const keepBaxterLightSurface = isBaxterRailCloneHints(visualHints) && !isDarkBackgroundColor(baseColors.surface);
  if (isBannerSplitCloneHints(visualHints)) {
    const { primary, accent } = resolveBannerSplitPalette(visualHints);
    return { ...baseColors, background: '#FFFFFF', surface: keepBaseLightSurface ? baseColors.surface : primary, primary, headings: primary, body: '#2F343D', accent };
  }
  if (isInterlockingArchCloneHints(visualHints)) {
    const { primary, accent } = resolveArchClonePalette(visualHints);
    return { ...baseColors, background: '#FFFFFF', surface: keepBaseLightSurface ? baseColors.surface : primary, primary, headings: primary, body: '#334155', accent };
  }
  const isDarkRail = Boolean(visualHints?.hasDarkSidebar || isDiagonalCloneHints(visualHints) || (visualHints?.sidebarBgHex && approxLum(visualHints.sidebarBgHex) < 0.45));
  if (isDarkRail && visualHints) {
    const railHex = visualHints.sidebarBgHex && approxLum(visualHints.sidebarBgHex) < 0.45 ? visualHints.sidebarBgHex.toUpperCase() : isDarkBackgroundColor(baseColors.surface) ? baseColors.surface : '#333336';
    return { ...baseColors, background: '#FFFFFF', surface: keepBaseLightSurface || keepBaxterLightSurface ? baseColors.surface : railHex, primary: railHex, headings: railHex, body: '#2F2E33', accent: pickVividAccentHex(visualHints, railHex, baseColors.accent) };
  }
  if (visualHints?.primaryHex || visualHints?.accentHex) {
    const primaryHex = (visualHints.primaryHex ?? visualHints.accentHex)!.toUpperCase(), accentHex = (visualHints.accentHex ?? primaryHex).toUpperCase();
    const brightPrimary = !isDark && approxLum(primaryHex) > 0.58;
    return { ...baseColors, primary: brightPrimary ? baseColors.primary : primaryHex, accent: brightPrimary ? primaryHex : accentHex };
  }
  return applyPaletteToDesignColors(baseColors, preset, isDark);
}
