const HEX_COLOR_REGEX = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
const RGB_COLOR_REGEX =
  /rgba?\(\s*(\d{1,3})\s*(?:,\s*|\s+)(\d{1,3})\s*(?:,\s*|\s+)(\d{1,3})(?:\s*(?:,|\/)\s*([0-9]*\.?[0-9]+%?))?\s*\)/gi;
const CSS_VAR_COLOR_REGEX =
  /--(?:primary|brand|accent|theme|color-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}|rgba?\([^;}{)]+\))/gi;

export function normalizeHex(hex: string): string {
  const clean = hex.trim().toUpperCase();
  if (clean.length === 4) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return clean;
}

function rgbChannelsToHex(
  rStr: string,
  gStr: string,
  bStr: string,
  alphaStr?: string,
): string | null {
  const r = Number(rStr);
  const g = Number(gStr);
  const b = Number(bStr);
  if (
    !Number.isInteger(r) ||
    !Number.isInteger(g) ||
    !Number.isInteger(b) ||
    r < 0 ||
    r > 255 ||
    g < 0 ||
    g > 255 ||
    b < 0 ||
    b > 255
  ) {
    return null;
  }
  if (alphaStr !== undefined) {
    const trimmed = alphaStr.trim();
    const alpha = trimmed.endsWith('%')
      ? Number(trimmed.slice(0, -1)) / 100
      : Number(trimmed);
    if (!Number.isFinite(alpha) || alpha <= 0.05) return null;
  }
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function extractRgbHexes(cssText: string): string[] {
  const results: string[] = [];
  for (const match of cssText.matchAll(RGB_COLOR_REGEX)) {
    const hex = rgbChannelsToHex(match[1]!, match[2]!, match[3]!, match[4]);
    if (hex) results.push(hex);
  }
  return results;
}

function parseCssColorToken(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(trimmed)) {
    return normalizeHex(trimmed);
  }
  return extractRgbHexes(trimmed)[0] ?? null;
}

function isNeutralHex(hex: string): boolean {
  const norm = normalizeHex(hex);
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  const maxDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
  return maxDiff < 14 && (r > 235 || r < 24 || (r > 190 && r < 240));
}

export function extractPaletteFromStyles(
  styleBlocks: string,
  themeColorRaw?: string,
): {
  primaryHex: string | null;
  secondaryHex: string | null;
  extractedHexTokens: string[];
} {
  const themeColorHex = parseCssColorToken(themeColorRaw);
  const varColorMatches = Array.from(styleBlocks.matchAll(CSS_VAR_COLOR_REGEX))
    .map((m) => parseCssColorToken(m[1]))
    .filter((hex): hex is string => Boolean(hex));
  const generalHexMatches = (styleBlocks.match(HEX_COLOR_REGEX) ?? []).map(normalizeHex);
  const generalRgbMatches = extractRgbHexes(styleBlocks);

  const allHexes = Array.from(
    new Set([
      ...(themeColorHex ? [themeColorHex] : []),
      ...varColorMatches,
      ...generalHexMatches,
      ...generalRgbMatches,
    ]),
  );

  const expressiveHexes = allHexes.filter((h) => !isNeutralHex(h));
  return {
    primaryHex: expressiveHexes[0] ?? allHexes[0] ?? null,
    secondaryHex: expressiveHexes[1] ?? allHexes[1] ?? null,
    extractedHexTokens: allHexes.slice(0, 10),
  };
}
