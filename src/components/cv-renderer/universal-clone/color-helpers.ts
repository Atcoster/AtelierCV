import type { CVColorConfig, UniversalCloneSpec } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { hexToRgba, isDarkHexColor } from '../renderer-utils';
import { getWcagContrastRatio } from '../sheet-backdrop-utils';

type RgbTuple = [number, number, number];

function parseSixHex(hex: string): RgbTuple | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(cleaned)) return null;
  const full =
    cleaned.length === 3 ? cleaned.split('').map((c) => `${c}${c}`).join('') : cleaned;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]: RgbTuple): string {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
}

function relativeLum([r, g, b]: RgbTuple): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Selects `#FFFFFF` or `#181613` maximizing WCAG contrast against `bgHex`. */
export function pickContrastInk(bgHex: string): '#FFFFFF' | '#181613' {
  return getWcagContrastRatio('#FFFFFF', bgHex) >= getWcagContrastRatio('#181613', bgHex)
    ? '#FFFFFF'
    : '#181613';
}

/**
 * Resolves accessible pill background and ink (`#FFFFFF` or `#181613`), preserving vibrant
 * brand accents (e.g. `#F7941D`) with crisp white ink via minimal proportional darkening.
 */
export function pickPillColors(
  bgHex: string,
  preferredInk: 'auto' | 'white' | 'dark' = 'auto',
): { bg: string; ink: '#FFFFFF' | '#181613' } {
  const rgb = parseSixHex(bgHex);
  if (!rgb) return { bg: bgHex, ink: pickContrastInk(bgHex) };

  const lum = relativeLum(rgb);
  const chroma = (Math.max(...rgb) - Math.min(...rgb)) / 255;
  const wantWhite = preferredInk === 'white' || (preferredInk === 'auto' && chroma >= 0.24 && lum < 0.65);

  if (preferredInk === 'dark') {
    if (getWcagContrastRatio('#181613', bgHex) >= 3.05) return { bg: bgHex, ink: '#181613' };
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      const cand = rgbToHex([
        rgb[0] + (255 - rgb[0]) * mid,
        rgb[1] + (255 - rgb[1]) * mid,
        rgb[2] + (255 - rgb[2]) * mid,
      ]);
      if (getWcagContrastRatio('#181613', cand) >= 3.05) hi = mid;
      else lo = mid;
    }
    return {
      bg: rgbToHex([
        rgb[0] + (255 - rgb[0]) * hi,
        rgb[1] + (255 - rgb[1]) * hi,
        rgb[2] + (255 - rgb[2]) * hi,
      ]),
      ink: '#181613',
    };
  }

  if (wantWhite) {
    if (getWcagContrastRatio('#FFFFFF', bgHex) >= 3.05) return { bg: bgHex, ink: '#FFFFFF' };
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      const cand = rgbToHex([rgb[0] * mid, rgb[1] * mid, rgb[2] * mid]);
      if (getWcagContrastRatio('#FFFFFF', cand) >= 3.05) lo = mid;
      else hi = mid;
    }
    return { bg: rgbToHex([rgb[0] * lo, rgb[1] * lo, rgb[2] * lo]), ink: '#FFFFFF' };
  }

  return { bg: bgHex, ink: pickContrastInk(bgHex) };
}

/** Checks whether active design colors still match the v1 extracted spec palette. */
export function isSamePalette(colors: CVColorConfig, palette: UniversalCloneSpec['palette']): boolean {
  return (
    colors.primary.toLowerCase() === palette.primary.toLowerCase() &&
    colors.accent.toLowerCase() === palette.accent.toLowerCase()
  );
}

/** Checks whether a hex color is neutral/achromatic gray, white, or black. */
export function isNeutralHex(hex: string): boolean {
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(cleaned)) return true;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return Math.max(r, g, b) - Math.min(r, g, b) <= 26;
}

/** Resolves the header band background hex behind a `main-top` header, recoloring non-neutral bands on v2+. */
export function resolveHeaderBandBg(
  spec: UniversalCloneSpec,
  colors: CVColorConfig,
): string | undefined {
  if (!spec.headerBandHex || spec.headerBox.placement !== 'main-top') return undefined;
  if (isSamePalette(colors, spec.palette) || isNeutralHex(spec.headerBandHex)) {
    return spec.headerBandHex;
  }
  return isDarkHexColor(colors.surface) ? hexToRgba(colors.accent, 0.14) : colors.surface;
}

/** Propagates spec skill and language styles onto the resolved template variant. */
export function buildEffectiveCloneVariant(
  baseVariant: ResolvedTemplateVariantStyle,
  spec: UniversalCloneSpec,
): ResolvedTemplateVariantStyle {
  const languageStyle =
    spec.languageStyle === 'bars'
      ? 'bars'
      : spec.languageStyle === 'rings'
        ? 'rings'
        : baseVariant.languageStyle;
  return { ...baseVariant, skillStyle: spec.skillStyle, languageStyle };
}
