import type { CVColorConfig } from '@/types';
import type { CVColorPalettePreset } from './types';

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function relativeLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 1;
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function lightenForDarkCanvas(hex: string, darkBg: string, minContrast = 4.6): string {
  if (contrastRatio(hex, darkBg) >= minContrast) {
    return hex;
  }
  const rgb = parseHexRgb(hex);
  if (!rgb) return '#F8FAFC';
  const [r, g, b] = rgb;
  for (let step = 1; step <= 18; step++) {
    const factor = step / 18;
    const nr = r + (248 - r) * factor;
    const ng = g + (250 - g) * factor;
    const nb = b + (252 - b) * factor;
    const candidate = rgbToHex(nr, ng, nb);
    if (contrastRatio(candidate, darkBg) >= minContrast) {
      return candidate;
    }
  }
  return '#E2E8F0';
}

export function isDarkBackgroundColor(hex: string): boolean {
  return relativeLuminance(hex) < 0.18;
}

/**
 * Applies a curated color palette cleanly onto a CV's color config.
 * - For light templates, maps every semantic color token directly from the palette.
 * - For dark-mode canvas templates (e.g., Noir Bento, Midnight Cyber), preserves
 *   the dark canvas hierarchy while adapting `primary` and `accent` to crisp,
 *   high-contrast luminous variants derived from the palette.
 */
export function applyPaletteToDesignColors(
  baseColors: CVColorConfig,
  palette: CVColorPalettePreset,
  isDarkTemplate?: boolean,
): CVColorConfig {
  const darkCanvas = isDarkTemplate ?? isDarkBackgroundColor(baseColors.background);

  if (darkCanvas) {
    const luminousAccent = lightenForDarkCanvas(palette.accent, baseColors.background, 4.8);
    return {
      ...baseColors,
      primary: luminousAccent,
      accent: luminousAccent,
    };
  }

  return {
    ...baseColors,
    background: palette.background,
    surface: palette.surface,
    primary: palette.primary,
    secondary: palette.secondary,
    accent: palette.accent,
    headings: palette.headings,
    body: palette.body,
    muted: palette.muted,
    borders: palette.borders,
    dividers: palette.dividers,
  };
}
