import { AlignmentType, convertMillimetersToTwip } from 'docx';
import type { CVDesignConfig } from '@/types';
import {
  getWcagContrastRatio,
  resolveReadableAccentText,
} from '@/components/cv-renderer/core/contrast-utils';

export interface DocxTheme {
  headingColor: string;
  accentColor: string;
  bodyColor: string;
  mutedColor: string;
  dividerColor: string;
  bodySize: number;
  titleSize: number;
  sectionHeadingSize: number;
  itemHeadingSize: number;
  metaSize: number;
  gradeSize: number;
  contactSize: number;
  bodyFont: string;
  headingFont: string;
  alignment: (typeof AlignmentType)[keyof typeof AlignmentType];
  uppercaseHeadings: boolean;
}

export function stripHash(hex: string, fallback = '181613'): string {
  const cleaned = hex.replace('#', '').trim();
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return cleaned
      .split('')
      .map((c) => `${c}${c}`)
      .join('')
      .toUpperCase();
  }
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned.toUpperCase() : fallback;
}

export function ensureHexWithHash(hex: string, fallback = '#181613'): string {
  return `#${stripHash(hex, fallback.replace('#', ''))}`;
}

export function ptToHalfPoints(pt: number): number {
  return Math.round(pt * 2);
}

export function mmToTwips(mm: number): number {
  return convertMillimetersToTwip(mm);
}

export function getAlignment(align: CVDesignConfig['typography']['alignment']) {
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'justify') return AlignmentType.JUSTIFIED;
  return AlignmentType.LEFT;
}

export function isDarkHexBg(hex: string): boolean {
  const safeHex = ensureHexWithHash(hex, '#FFFFFF');
  return getWcagContrastRatio('#FFFFFF', safeHex) > getWcagContrastRatio('#181613', safeHex);
}

const DOCX_SAFE_SERIFS = new Set([
  'Newsreader',
  'Playfair Display',
  'Merriweather',
  'Lora',
  'Libre Baskerville',
  'Fraunces',
  'Cormorant Garamond',
  'Instrument Serif',
  'Bodoni Moda',
  'Cinzel',
]);
const DOCX_SAFE_MONO = new Set(['JetBrains Mono', 'Fira Code']);
const WORD_NATIVE_FONTS = new Set([
  'Georgia',
  'Calibri',
  'Arial',
  'Times New Roman',
  'Garamond',
  'Verdana',
  'Consolas',
]);

export function resolveDocxFont(fontName: string | undefined, fallback: string): string {
  const clean = fontName?.trim();
  if (!clean) return fallback;
  if (WORD_NATIVE_FONTS.has(clean)) return clean;
  if (DOCX_SAFE_MONO.has(clean)) return 'Consolas';
  if (DOCX_SAFE_SERIFS.has(clean)) return 'Georgia';
  return 'Calibri';
}

export function createDocxTheme(design?: CVDesignConfig): DocxTheme {
  const fontSizePt = design?.typography.fontSizePt ?? 10.5;
  const headingScale = design?.typography.headingScale ?? 1.35;
  const bgHex = design?.colors.background ?? '#FFFFFF';
  const rawAccent = design?.colors.accent ?? design?.colors.primary ?? '#1B4332';
  const readableAccent = resolveReadableAccentText(
    rawAccent,
    bgHex,
    design?.colors.primary ?? '#1B4332',
  );
  return {
    headingColor: stripHash(design?.colors.headings ?? '#181613', '181613'),
    accentColor: stripHash(readableAccent, '1B4332'),
    bodyColor: stripHash(design?.colors.body ?? '#2B2823', '2B2823'),
    mutedColor: stripHash(
      resolveReadableAccentText(design?.colors.muted ?? '#6E685F', bgHex, '#4A463F'),
      '4A463F',
    ),
    dividerColor: stripHash(design?.colors.dividers ?? '#D6D0C4', 'D6D0C4'),
    bodySize: ptToHalfPoints(fontSizePt),
    titleSize: ptToHalfPoints(fontSizePt * headingScale * 1.45),
    sectionHeadingSize: ptToHalfPoints(fontSizePt * 1.08),
    itemHeadingSize: ptToHalfPoints(fontSizePt * 1.05),
    metaSize: ptToHalfPoints(Math.max(8, fontSizePt - 0.8)),
    gradeSize: ptToHalfPoints(Math.max(8, fontSizePt - 0.6)),
    contactSize: ptToHalfPoints(Math.max(8, fontSizePt - 1)),
    bodyFont: resolveDocxFont(design?.typography.bodyFont, 'Calibri'),
    headingFont: resolveDocxFont(design?.typography.headingFont, 'Georgia'),
    alignment: getAlignment(design?.typography.alignment ?? 'left'),
    uppercaseHeadings: design?.typography.sectionHeadingTransform === 'uppercase',
  };
}

/** Creates an accessible inverted/tinted theme for colored or dark sidebars and banners. */
export function createInvertedDocxTheme(base: DocxTheme, bgHex: string): DocxTheme {
  const safeBg = ensureHexWithHash(bgHex, '#181613');
  const darkBg = isDarkHexBg(safeBg);
  if (!darkBg) {
    return {
      ...base,
      headingColor: '181613',
      accentColor: stripHash(resolveReadableAccentText(`#${base.accentColor}`, safeBg, '#181613')),
      bodyColor: '24211D',
      mutedColor: '4A463F',
      dividerColor: 'BFB7AA',
    };
  }
  const whiteRatio = getWcagContrastRatio('#FFFFFF', safeBg);
  return {
    ...base,
    headingColor: 'FFFFFF',
    accentColor: stripHash(resolveReadableAccentText(`#${base.accentColor}`, safeBg, '#FFFFFF')),
    bodyColor: whiteRatio < 6.5 ? 'FFFFFF' : 'F3F4F6',
    mutedColor: whiteRatio < 6.5 ? 'F8FAFC' : 'D1D5DB',
    dividerColor: whiteRatio < 6.5 ? 'F3F4F6' : '64748B',
  };
}
