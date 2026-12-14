import type { CVColorConfig } from '@/types';
import {
  getWcagContrastRatio,
  mixRgbToHex,
  parseHexRgb,
  pickHigherContrastInk,
  resolveReadableAccentText,
} from './contrast-utils';

export { getWcagContrastRatio, resolveReadableAccentText };

export function buildTonalPalette(
  primaryHex: string,
  accentHex: string,
  isDarkBg: boolean,
  count: number,
): string[] {
  const accentRgb = parseHexRgb(accentHex) ?? [27, 67, 50];
  const primaryRgb = parseHexRgb(primaryHex) ?? [43, 40, 35];
  const white: [number, number, number] = [255, 255, 255];
  const slate: [number, number, number] = [100, 116, 139];

  const baseSteps = isDarkBg
    ? [
        mixRgbToHex(accentRgb, white, 0.05),
        '#FFFFFF',
        mixRgbToHex(accentRgb, white, 0.42),
        mixRgbToHex(white, slate, 0.35),
        mixRgbToHex(accentRgb, white, 0.68),
        mixRgbToHex(white, slate, 0.58),
      ]
    : [
        mixRgbToHex(accentRgb, accentRgb, 0),
        mixRgbToHex(primaryRgb, white, 0.12),
        mixRgbToHex(accentRgb, white, 0.36),
        mixRgbToHex(primaryRgb, white, 0.48),
        mixRgbToHex(accentRgb, slate, 0.45),
        mixRgbToHex(primaryRgb, white, 0.7),
      ];

  const palette: string[] = [];
  for (let i = 0; i < Math.max(1, count); i++) {
    palette.push(baseSteps[i % baseSteps.length]!);
  }
  return palette;
}

export function isDarkHexColor(hex: string): boolean {
  const rgb = parseHexRgb(hex);
  if (!rgb) return false;
  const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return luminance < 0.55;
}

export function contrastInkForBg(
  bgHex: string,
  lightInk = '#FFFFFF',
  darkInk = '#181613',
): string {
  return pickHigherContrastInk(bgHex, lightInk, darkInk);
}

export function hexToRgba(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) {
    return `rgba(27, 67, 50, ${alpha})`;
  }
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

export function buildDarkSidebarColors(colors: CVColorConfig): CVColorConfig {
  const isDarkBg = isDarkHexColor(colors.primary);
  if (!isDarkBg) {
    return {
      ...colors,
      background: colors.primary,
      surface: 'rgba(24, 22, 19, 0.08)',
      primary: '#181613',
      secondary: '#2B2823',
      accent: resolveReadableAccentText(colors.accent, colors.primary, '#181613'),
      headings: '#181613',
      body: '#2B2823',
      muted: '#4A463F',
      borders: 'rgba(24, 22, 19, 0.2)',
      dividers: 'rgba(24, 22, 19, 0.18)',
    };
  }
  const whiteRatio = getWcagContrastRatio('#FFFFFF', colors.primary);
  const readableSecondary = whiteRatio < 6.5 ? '#FFFFFF' : 'rgba(255, 255, 255, 0.88)';
  const readableMuted = whiteRatio < 6.5 ? 'rgba(255, 255, 255, 0.94)' : 'rgba(255, 255, 255, 0.78)';
  return {
    ...colors,
    background: colors.primary,
    surface: 'rgba(255, 255, 255, 0.11)',
    primary: '#FFFFFF',
    secondary: readableSecondary,
    accent: resolveReadableAccentText(colors.accent, colors.primary, '#FFFFFF'),
    headings: '#FFFFFF',
    body: whiteRatio < 6.5 ? '#FFFFFF' : 'rgba(255, 255, 255, 0.94)',
    muted: readableMuted,
    borders: 'rgba(255, 255, 255, 0.24)',
    dividers: 'rgba(255, 255, 255, 0.22)',
  };
}
