import type { CVDesignConfig } from '@/types';
import { pickAllowedFont, mergeUniversalCloneRefinement } from '@/lib/ai/template-gen/ai-clone-refiner';
import type { AiCloneRefinement } from '@/lib/ai/template-gen/ai-clone-schema';
import { ALLOWED_FONT_NAMES, ensureReadableColor, relativeLuminance, sanitizeHexColor } from '@/lib/ai/template-gen/sanitize';
import { cropAndResampleSheet } from './resample';
import type { StructuralFidelityReport } from './structural-fidelity';

export const POLISH_SCORE_W = 160;
export const POLISH_SCORE_H = 226;

/** Downsamples a 560x792 (or arbitrary) RGBA buffer to 160x226 via bilinear sampling. */
export function downsampleRgba(
  src: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW = POLISH_SCORE_W,
  dstH = POLISH_SCORE_H,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  for (let dy = 0; dy < dstH; dy++) {
    const syF = ((dy + 0.5) / dstH) * srcH - 0.5;
    const y0 = Math.max(0, Math.min(srcH - 1, Math.floor(syF)));
    const y1 = Math.max(0, Math.min(srcH - 1, y0 + 1));
    const fy = Math.max(0, Math.min(1, syF - y0));
    for (let dx = 0; dx < dstW; dx++) {
      const sxF = ((dx + 0.5) / dstW) * srcW - 0.5;
      const x0 = Math.max(0, Math.min(srcW - 1, Math.floor(sxF)));
      const x1 = Math.max(0, Math.min(srcW - 1, x0 + 1));
      const fx = Math.max(0, Math.min(1, sxF - x0));
      const i00 = (y0 * srcW + x0) * 4;
      const i10 = (y0 * srcW + x1) * 4;
      const i01 = (y1 * srcW + x0) * 4;
      const i11 = (y1 * srcW + x1) * 4;
      const di = (dy * dstW + dx) * 4;
      for (let c = 0; c < 3; c++) {
        const top = src[i00 + c]! * (1 - fx) + src[i10 + c]! * fx;
        const bot = src[i01 + c]! * (1 - fx) + src[i11 + c]! * fx;
        out[di + c] = Math.round(top * (1 - fy) + bot * fy);
      }
      out[di + 3] = 255;
    }
  }
  return out;
}

/** Crops mockup padding from decoded reference RGBA and downsamples to 160x226. */
export function normalizeReferenceForScoring(
  src: Uint8ClampedArray,
  srcW: number,
  srcH: number,
): Uint8ClampedArray {
  const cropped = cropAndResampleSheet(src, srcW, srcH);
  return downsampleRgba(cropped.rgba, cropped.w, cropped.h);
}

/** Applies an AI refinement patch onto a cloned `CVDesignConfig` while keeping traced shapes 100% locked. */
export function applyCloneRefinementToDesign(
  baseDesign: CVDesignConfig,
  ai: AiCloneRefinement,
): CVDesignConfig {
  const next = structuredClone(baseDesign);
  if (next.universalClone) {
    next.universalClone = mergeUniversalCloneRefinement(next.universalClone, ai);
  }

  const headingFont = pickAllowedFont(ai.typography?.headingFont);
  const bodyFont = pickAllowedFont(ai.typography?.bodyFont);
  const monoFont = pickAllowedFont(ai.typography?.monoFont);
  next.typography = {
    ...next.typography,
    headingFont: headingFont ?? next.typography.headingFont,
    bodyFont: bodyFont ?? next.typography.bodyFont,
    monoFont: monoFont ?? next.typography.monoFont,
    sectionHeadingTransform: ai.typography?.sectionHeadingTransform ?? next.typography.sectionHeadingTransform,
    alignment: ai.typography?.alignment ?? next.typography.alignment,
  };

  if (ai.palette) {
    const bg = ai.palette.background ? sanitizeHexColor(ai.palette.background, next.colors.background) : next.colors.background;
    const isDarkBg = relativeLuminance(bg) < 0.25;
    const primary = ai.palette.primary ? sanitizeHexColor(ai.palette.primary, next.colors.primary) : next.colors.primary;
    next.colors = {
      ...next.colors,
      background: bg,
      surface: ai.palette.surface ? sanitizeHexColor(ai.palette.surface, next.colors.surface) : next.colors.surface,
      primary,
      accent: ai.palette.accent ? sanitizeHexColor(ai.palette.accent, next.colors.accent) : next.colors.accent,
      headings: ensureReadableColor(primary, bg, 4.0, isDarkBg ? '#F8FAFC' : '#181613'),
    };
  }

  if (ai.universal?.hasPhoto === false) {
    next.photoSettings = { ...next.photoSettings, enabled: false };
  } else if (ai.universal?.photoFrame) {
    next.photoSettings = { ...next.photoSettings, frame: ai.universal.photoFrame };
  }
  if (ai.universal?.skillStyle) next.icons = { ...next.icons, skillStyle: ai.universal.skillStyle };
  if (ai.universal?.languageStyle === 'rings' || ai.universal?.languageStyle === 'bars') {
    next.icons = { ...next.icons, languageStyle: ai.universal.languageStyle };
  }
  return next;
}

/** Returns true if AI changed typography or universal micro-tokens cleanly. */
export function hasMicroTokenDiff(prev: CVDesignConfig, next: CVDesignConfig): boolean {
  if (
    prev.typography.headingFont !== next.typography.headingFont ||
    prev.typography.bodyFont !== next.typography.bodyFont ||
    prev.typography.sectionHeadingTransform !== next.typography.sectionHeadingTransform ||
    prev.typography.alignment !== next.typography.alignment
  ) {
    return true;
  }
  const a = prev.universalClone;
  const b = next.universalClone;
  if (!a || !b) return false;
  const keys = [
    'headingStyle', 'summaryHeadingStyle', 'mainHeadingStyle', 'sidebarHeadingStyle',
    'sidebarHeadingAlign', 'headingColorRole', 'pillInk', 'sidebarDividerStyle',
    'sidebarDividerColorRole', 'timelineStyle', 'timelineBarWidthPx', 'entryBodyStyle',
    'skillStyle', 'languageStyle',
  ] as const;
  return (
    keys.some((k) => a[k] !== b[k]) ||
    a.headerBox.nameStyle !== b.headerBox.nameStyle ||
    a.headerBox.align !== b.headerBox.align ||
    a.photoSlot?.ringStyle !== b.photoSlot?.ringStyle ||
    a.photoSlot?.frame !== b.photoSlot?.frame
  );
}

/** Builds a visual comparison prompt pairing Image 1 (reference) and Image 2 (rendered pass-1). */
export function buildVisualPolishPrompts(
  designConfig: CVDesignConfig,
  baseline: StructuralFidelityReport,
): { systemPrompt: string; userPrompt: string } {
  const systemPrompt = [
    'You are a Principal Visual Polish Architect for AtelierCV.',
    'Compare Image 1 (target reference CV) against Image 2 (our current HTML/CSS rendered CV).',
    'Keep vector background geometry locked; return ONLY JSON matching AiCloneRefinementSchema to fix visible discrepancies in colors, fonts, heading underlines, pill ink, sidebar alignment, divider tone, portrait ringStyle, or entryBodyStyle.',
    `Allowed Fonts (exact spelling): ${ALLOWED_FONT_NAMES.join(', ')}`,
  ].join('\n');

  const u = designConfig.universalClone;
  const currentTokens = {
    typography: {
      headingFont: designConfig.typography.headingFont,
      bodyFont: designConfig.typography.bodyFont,
      sectionHeadingTransform: designConfig.typography.sectionHeadingTransform,
      alignment: designConfig.typography.alignment,
    },
    palette: {
      background: designConfig.colors.background,
      surface: designConfig.colors.surface,
      primary: designConfig.colors.primary,
      accent: designConfig.colors.accent,
      headerBandHex: u?.headerBandHex,
      contactStripHex: u?.contactStripHex,
    },
    universal: u
      ? {
          headerAlign: u.headerBox.align,
          nameStyle: u.headerBox.nameStyle,
          headingStyle: u.headingStyle,
          summaryHeadingStyle: u.summaryHeadingStyle,
          mainHeadingStyle: u.mainHeadingStyle,
          sidebarHeadingStyle: u.sidebarHeadingStyle,
          sidebarHeadingAlign: u.sidebarHeadingAlign,
          headingColorRole: u.headingColorRole,
          pillInk: u.pillInk,
          sidebarDividerStyle: u.sidebarDividerStyle,
          sidebarDividerColorRole: u.sidebarDividerColorRole,
          timelineStyle: u.timelineStyle,
          timelineBarWidthPx: u.timelineBarWidthPx,
          entryBodyStyle: u.entryBodyStyle,
          skillStyle: u.skillStyle,
          languageStyle: u.languageStyle,
          ringStyle: u.photoSlot?.ringStyle,
          photoFrame: u.photoSlot?.frame,
        }
      : undefined,
  };

  const userPrompt = [
    `Baseline Fidelity: overall=${baseline.overallScore}%, backdrop=${baseline.backdropScore}%, palette=${baseline.paletteScore}%, layout=${baseline.layoutScore}%.`,
    baseline.mismatchNotes.length > 0 ? `Detected Mismatches: ${baseline.mismatchNotes.join('; ')}.` : '',
    `Current Tokens: ${JSON.stringify(currentTokens)}`,
    'Adjust ONLY what visibly differs between Image 1 and Image 2.',
  ]
    .filter(Boolean)
    .join('\n');

  return { systemPrompt, userPrompt };
}
