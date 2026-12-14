export type RgbTuple = [number, number, number];

export function parseHexRgb(hex: string): RgbTuple | null {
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

export function getRelativeLuminance([r, g, b]: RgbTuple): number {
  const toLinear = (c: number) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function mixRgbToHex(a: RgbTuple, b: RgbTuple, weightB: number): string {
  const w = Math.max(0, Math.min(1, weightB));
  const channels = [0, 1, 2].map((i) => Math.round(a[i]! * (1 - w) + b[i]! * w));
  return `#${channels.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Calculates WCAG 2.1 contrast ratio `(max + 0.05) / (min + 0.05)` between two hex colors. */
export function getWcagContrastRatio(hexA: string, hexB: string): number {
  const rgbA = parseHexRgb(hexA);
  const rgbB = parseHexRgb(hexB);
  if (!rgbA || !rgbB) return 21;
  const lumA = getRelativeLuminance(rgbA);
  const lumB = getRelativeLuminance(rgbB);
  return (Math.max(lumA, lumB) + 0.05) / (Math.min(lumA, lumB) + 0.05);
}

/** Picks whichever candidate ink achieves higher WCAG contrast against `bgHex`. */
export function pickHigherContrastInk(
  bgHex: string,
  lightInk = '#FFFFFF',
  darkInk = '#181613',
): string {
  return getWcagContrastRatio(lightInk, bgHex) >= getWcagContrastRatio(darkInk, bgHex)
    ? lightInk
    : darkInk;
}

/** Ensures an accent text color meets >= `minRatio` (default 4.5:1) against `bgHex`. */
export function resolveReadableAccentText(
  accentHex: string,
  bgHex: string,
  fallbackHex?: string,
  minRatio = 4.5,
): string {
  const bgRgb = parseHexRgb(bgHex);
  const bgLuminance = bgRgb ? getRelativeLuminance(bgRgb) : 1;
  const targetInk = pickHigherContrastInk(bgHex, '#FFFFFF', '#181613');
  const accentRgb = parseHexRgb(accentHex);
  if (!bgRgb || !accentRgb) return fallbackHex ?? targetInk;
  if (getWcagContrastRatio(accentHex, bgHex) >= minRatio) return accentHex;

  const targetRgb: RgbTuple = bgLuminance >= 0.179 ? [24, 22, 19] : [255, 255, 255];
  for (let step = 5; step <= 95; step += 5) {
    const candidate = mixRgbToHex(accentRgb, targetRgb, step / 100);
    if (getWcagContrastRatio(candidate, bgHex) >= minRatio) return candidate;
  }
  return fallbackHex ?? targetInk;
}
