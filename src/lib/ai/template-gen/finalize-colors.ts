import type { CVDesignConfig } from '@/types';
import { isBannerSplitCloneHints, resolveBannerSplitPalette } from '../template-clone-layout';
import { pickVividAccentHex, type ReferenceVisualHints } from '../template-variations';
import { resolveArchClonePalette, type VisualCloneMode } from '../template-visual-matcher';
import type { AiTemplateDraft } from './draft-schema';
import {
  contrastRatio,
  ensureReadableColor,
  relativeLuminance,
  sanitizeHexColor,
} from './sanitize';

/** Sanitizes and contrast-checks all template colors with LLM05 hardening and dark-sidebar preservation. */
export function resolveFinalColors(params: {
  draft: AiTemplateDraft;
  baseDesign: CVDesignConfig;
  isDiagonalClone: boolean;
  isArchClone?: boolean;
  cloneMode?: VisualCloneMode;
  visualHints?: ReferenceVisualHints;
}): CVDesignConfig['colors'] {
  const { draft, baseDesign, isDiagonalClone, isArchClone = false, cloneMode = 'exact-clone', visualHints } = params;
  const overrideColors = Boolean(draft.promptOverrideFlags?.colors);
  const overrideDarkCanvas = draft.promptOverrideFlags?.darkCanvas;
  const isPaletteFresh = cloneMode === 'same-shape-fresh-palette';
  const keepBaseLightSurface = cloneMode === 'same-colors-fresh-layout' && relativeLuminance(baseDesign.colors.surface) >= 0.25;
  const univ = cloneMode !== 'same-colors-fresh-layout' ? visualHints?.universalClone : undefined;

  if (univ) {
    const background = sanitizeHexColor(draft.colors.background, univ.palette.background);
    const univIsDark = relativeLuminance(background) < 0.25;
    const useDraftPalette = isPaletteFresh || overrideColors;
    const rawPrimary = useDraftPalette ? draft.colors.primary : univ.palette.primary;
    const rawSurface = useDraftPalette ? draft.colors.surface : univ.palette.surface;
    const rawAccent = useDraftPalette ? draft.colors.accent : univ.palette.accent;
    const primary = sanitizeHexColor(rawPrimary, univ.palette.primary);
    const surface = sanitizeHexColor(rawSurface, univ.palette.surface);
    const accent = sanitizeHexColor(rawAccent, univ.palette.accent);
    return {
      ...baseDesign.colors,
      background,
      surface,
      primary,
      accent,
      headings: ensureReadableColor(useDraftPalette ? draft.colors.headings : primary, background, 4.0, univIsDark ? '#F8FAFC' : '#181613'),
      body: ensureReadableColor(draft.colors.body, background, 4.5, univIsDark ? '#E2E8F0' : '#2B2823'),
      muted: ensureReadableColor(draft.colors.muted, background, 3.0, univIsDark ? '#94A3B8' : '#64748B'),
      borders: sanitizeHexColor(draft.colors.borders, baseDesign.colors.borders),
      dividers: sanitizeHexColor(draft.colors.dividers, baseDesign.colors.dividers),
    };
  }

  if ((isArchClone || isBannerSplitCloneHints(visualHints)) && !isPaletteFresh && !overrideColors) {
    const { primary, accent } = isBannerSplitCloneHints(visualHints)
      ? resolveBannerSplitPalette(visualHints)
      : resolveArchClonePalette(visualHints);
    const safePrimary = sanitizeHexColor(primary, '#0C3354');
    const safeAccent = sanitizeHexColor(accent, '#B57C4E');
    return {
      ...baseDesign.colors,
      background: '#FFFFFF',
      surface: keepBaseLightSurface ? baseDesign.colors.surface : safePrimary,
      primary: safePrimary,
      accent: safeAccent,
      headings: safePrimary,
      body: ensureReadableColor(draft.colors.body, '#FFFFFF', 4.5, '#334155'),
      muted: ensureReadableColor(draft.colors.muted, '#FFFFFF', 3.0, '#64748B'),
      borders: sanitizeHexColor(draft.colors.borders, baseDesign.colors.borders),
      dividers: sanitizeHexColor(draft.colors.dividers, baseDesign.colors.dividers),
    };
  }

  const baseIsDark = relativeLuminance(baseDesign.colors.background) < 0.25;
  const requestedBg = sanitizeHexColor(draft.colors.background, baseDesign.colors.background);
  const allowDarkBg = overrideDarkCanvas === true || (baseIsDark && overrideDarkCanvas !== false);
  const background =
    !allowDarkBg && relativeLuminance(requestedBg) < 0.8
      ? '#FFFFFF'
      : requestedBg;

  const isDarkBg = relativeLuminance(background) < 0.25;

  // Preserve dark sidebar surface BEFORE accent validation so bright accents on dark rails survive intact
  const requestedSurface = sanitizeHexColor(draft.colors.surface, baseDesign.colors.surface);
  const explicitLightSidebar = draft.promptOverrideFlags?.sidebar && (draft.sidebarStyle === 'clean' || draft.sidebarStyle === 'tinted');
  const usesDarkSidebar =
    !explicitLightSidebar &&
    (isDiagonalClone ||
      baseDesign.layout.sidebarStyle === 'full-bleed-dark' ||
      draft.sidebarStyle === 'full-bleed-dark' ||
      relativeLuminance(requestedSurface) < 0.25 ||
      Boolean(visualHints?.hasDarkSidebar));
  const lockedSidebarHex =
    !overrideColors && !isPaletteFresh && usesDarkSidebar && visualHints?.sidebarBgHex && relativeLuminance(visualHints.sidebarBgHex) < 0.35
      ? sanitizeHexColor(visualHints.sidebarBgHex, baseDesign.colors.surface)
      : undefined;
  const preserveLightPanel =
    !overrideColors &&
    (keepBaseLightSurface ||
      (baseDesign.layout.premiumVariant === 'baxter-rail' && relativeLuminance(baseDesign.colors.surface) >= 0.25) ||
      (isPaletteFresh && (baseDesign.layout.premiumVariant === 'bronze-cards' || baseDesign.layout.sidebarStyle === 'clean' || baseDesign.layout.sidebarStyle === 'tinted') && relativeLuminance(baseDesign.colors.surface) >= 0.25));
  const darkSurfaceFallback =
    overrideColors && relativeLuminance(sanitizeHexColor(draft.colors.primary, '#FFFFFF')) < 0.35
      ? sanitizeHexColor(draft.colors.primary, baseDesign.colors.surface)
      : baseDesign.colors.surface;
  const surface =
    preserveLightPanel
      ? baseDesign.colors.surface
      : lockedSidebarHex ??
        (usesDarkSidebar
          ? relativeLuminance(requestedSurface) < 0.35
            ? requestedSurface
            : darkSurfaceFallback
          : requestedSurface);

  const primary =
    lockedSidebarHex ??
    ensureReadableColor(
      draft.colors.primary,
      background,
      isDarkBg ? 4.5 : 3.2,
      baseDesign.colors.primary,
    );
  const lockedVisualAccent =
    !overrideColors && !isPaletteFresh && visualHints && (visualHints.primaryHex || visualHints.accentHex)
      ? sanitizeHexColor(
          usesDarkSidebar
            ? pickVividAccentHex(visualHints, surface, draft.colors.accent)
            : (visualHints.accentHex ?? visualHints.primaryHex),
          baseDesign.colors.accent,
        )
      : undefined;
  const sanitizedAccent = lockedVisualAccent ?? sanitizeHexColor(draft.colors.accent, baseDesign.colors.accent);
  const accent =
    lockedVisualAccent &&
    (contrastRatio(sanitizedAccent, surface) >= 2.2 || contrastRatio(sanitizedAccent, background) >= 2.2)
      ? sanitizedAccent
      : usesDarkSidebar && contrastRatio(sanitizedAccent, surface) >= 3.0
        ? sanitizedAccent
        : ensureReadableColor(sanitizedAccent, background, 2.6, primary);
  const headings = ensureReadableColor(
    lockedSidebarHex ?? draft.colors.headings,
    background,
    5.5,
    isDarkBg ? '#F8FAFC' : '#181613',
  );
  const body = ensureReadableColor(
    draft.colors.body,
    background,
    4.5,
    isDarkBg ? '#E2E8F0' : '#2B2823',
  );
  const muted = ensureReadableColor(
    draft.colors.muted,
    background,
    3.0,
    isDarkBg ? '#94A3B8' : '#6E685F',
  );

  const borders = sanitizeHexColor(draft.colors.borders, baseDesign.colors.borders);
  const dividers = sanitizeHexColor(draft.colors.dividers, baseDesign.colors.dividers);

  return {
    ...baseDesign.colors,
    background,
    surface,
    primary,
    accent,
    headings,
    body,
    muted,
    borders,
    dividers,
  };
}
