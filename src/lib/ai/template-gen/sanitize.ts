import { ALLOWED_CV_FONT_NAMES, TEMPLATE_ID_SET } from './types';

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const ALLOWED_FONT_NAMES: readonly string[] = ALLOWED_CV_FONT_NAMES;
const ALLOWED_FONT_LOOKUP = new Map<string, string>(
  ALLOWED_FONT_NAMES.map((font) => [font.toLowerCase(), font]),
);

function parseHexToRgb(hex: string): [number, number, number] | null {
  if (!HEX_COLOR_REGEX.test(hex)) return null;
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return [r, g, b];
}

export function relativeLuminance(hex: string): number {
  const rgb = parseHexToRgb(hex);
  if (!rgb) return 1;
  const [r, g, b] = rgb.map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function sanitizeHexColor(candidate: string | undefined, fallback: string): string {
  const trimmed = candidate?.trim();
  if (!trimmed || !HEX_COLOR_REGEX.test(trimmed)) {
    return fallback;
  }
  return trimmed.toUpperCase();
}

export function ensureReadableColor(
  candidate: string | undefined,
  againstBg: string,
  minRatio: number,
  fallback: string,
): string {
  const safe = sanitizeHexColor(candidate, fallback);
  if (contrastRatio(safe, againstBg) >= minRatio) {
    return safe;
  }
  if (contrastRatio(fallback, againstBg) >= minRatio) {
    return fallback;
  }
  return relativeLuminance(againstBg) < 0.35 ? '#F8FAFC' : '#181613';
}

export function sanitizeFont(candidate: string | undefined, fallback: string): string {
  const trimmed = candidate?.trim();
  if (!trimmed) return fallback;
  return ALLOWED_FONT_LOOKUP.get(trimmed.toLowerCase()) ?? fallback;
}

export function sanitizeBaseTemplateId(
  candidate: string | undefined,
  preferred: string | undefined,
): string {
  if (candidate && TEMPLATE_ID_SET.has(candidate)) {
    return candidate;
  }
  if (preferred && TEMPLATE_ID_SET.has(preferred)) {
    return preferred;
  }
  return 'editorial-classic';
}
