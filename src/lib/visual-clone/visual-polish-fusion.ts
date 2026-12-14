import type { CVDesignConfig, DetectedPhotoSlot } from '@/types';
import { ALLOWED_FONT_NAMES } from '@/lib/ai/template-gen/sanitize';
import { scoreStructuralChrome, type StructuralFidelityReport } from './structural-fidelity';

export interface PolishReferenceImage {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64Data: string;
}

/** Scores a fused CV render against ALL uploaded references by taking the best harmony ceiling per axis. */
export function scoreMultiImageFusionHarmony(
  refBuffers160: Uint8ClampedArray[],
  rendered160: Uint8ClampedArray,
  w: number,
  h: number,
  photoSlot?: DetectedPhotoSlot,
): StructuralFidelityReport {
  if (refBuffers160.length === 0) {
    return { overallScore: 80, backdropScore: 80, paletteScore: 80, layoutScore: 80, mismatchNotes: [] };
  }
  const reports = refBuffers160.map((refBuf) => scoreStructuralChrome(refBuf, rendered160, w, h, photoSlot));
  const backdropScore = Math.max(...reports.map((r) => r.backdropScore));
  const paletteScore = Math.max(...reports.map((r) => r.paletteScore));
  const layoutScore = Math.max(...reports.map((r) => r.layoutScore));
  const overallScore = Math.max(0, Math.min(100, Math.round(0.55 * backdropScore + 0.3 * paletteScore + 0.15 * layoutScore)));
  const topLayout = reports.reduce((best, cur) => (cur.layoutScore >= best.layoutScore ? cur : best), reports[0]!);
  return {
    overallScore,
    backdropScore,
    paletteScore,
    layoutScore,
    mismatchNotes: topLayout.mismatchNotes,
  };
}

/** Builds a multi-image visual harmony polish prompt pairing Images 1..N (references) with Image N+1 (rendered CV). */
export function buildMultiImagePolishPrompts(
  designConfig: CVDesignConfig,
  referenceCount: number,
  baseline: StructuralFidelityReport,
): { systemPrompt: string; userPrompt: string } {
  const systemPrompt = [
    'You are a Principal Visual Fusion & Polish Architect for AtelierCV.',
    `Images 1 to ${referenceCount} are the user's inspiration CVs. Image ${referenceCount + 1} is our current HTML/CSS rendered fused CV.`,
    'Keep the fused vector background geometry intact; do NOT collapse the design back into only Image 1.',
    'Instead, polish typography harmony, WCAG contrast, section heading style, divider balance, pill ink legibility, portrait ringStyle, and widget craft so the rendered CV elevates the best traits of all uploaded inspiration images.',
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
          timelineStyle: u.timelineStyle,
          entryBodyStyle: u.entryBodyStyle,
          skillStyle: u.skillStyle,
          languageStyle: u.languageStyle,
          ringStyle: u.photoSlot?.ringStyle,
          photoFrame: u.photoSlot?.frame,
        }
      : undefined,
  };

  const userPrompt = [
    `Multi-Image Harmony Score: overall=${baseline.overallScore}%, backdrop=${baseline.backdropScore}%, palette=${baseline.paletteScore}%, layout=${baseline.layoutScore}%.`,
    baseline.mismatchNotes.length > 0 ? `Harmony Notes: ${baseline.mismatchNotes.join('; ')}.` : '',
    `Current Tokens: ${JSON.stringify(currentTokens)}`,
    'Refine only typography, contrast, and micro-tokens that meaningfully improve visual cohesion across the uploaded inspirations.',
  ]
    .filter(Boolean)
    .join('\n');

  return { systemPrompt, userPrompt };
}
