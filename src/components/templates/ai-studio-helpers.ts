import type { CVDesignConfig, TemplateCategoryOption } from '@/types';
import { CV_COLOR_PALETTES, type CVColorPalettePreset } from '@/lib/templates';

export interface GeneratedTemplateDraft {
  name: string;
  description: string;
  category: TemplateCategoryOption;
  baseTemplateId: string;
  designConfig: CVDesignConfig;
  samplePrompt: string;
  mode: 'llm' | 'deterministic-fallback';
  providerUsed: string;
  modelUsed?: string;
  warnings: string[];
  fidelityScore?: number;
}

export type DensityLevel = 'compact' | 'balanced' | 'airy';

export interface QuickFontPairing {
  id: string;
  label: string;
  headingFont: string;
  bodyFont: string;
}

type Translator = (key: string, params?: Record<string, string | number>) => string;

const QUICK_FONT_PAIRING_SPECS: ReadonlyArray<readonly [string, string, string, string]> = [
  ['fraunces-manrope', 'Fraunces', 'Manrope', 'fontStyleSoftEditorial'],
  ['syne-outfit', 'Syne', 'Outfit', 'fontStyleAvantGarde'],
  ['bricolage-inter', 'Bricolage Grotesque', 'Inter', 'fontStyleDesignStudio'],
  ['cormorant-jakarta', 'Cormorant Garamond', 'Plus Jakarta Sans', 'fontStyleLuxurySerif'],
  ['bodoni-work-sans', 'Bodoni Moda', 'Work Sans', 'fontStyleHighFashion'],
  ['sora-figtree', 'Sora', 'Figtree', 'fontStyleModernTech'],
  ['instrument-dm', 'Instrument Serif', 'DM Sans', 'fontStyleCrispEditorial'],
  ['cinzel-lato', 'Cinzel', 'Lato', 'fontStyleArchitectural'],
  ['archivo-inter', 'Archivo', 'Inter', 'fontStyleSwissPoster'],
  ['outfit-urbanist', 'Outfit', 'Urbanist', 'fontStyleGeometricMinimal'],
  ['poppins-manrope', 'Poppins', 'Manrope', 'fontStyleModernFriendly'],
  ['newsreader-jakarta', 'Newsreader', 'Plus Jakarta Sans', 'fontStyleEditorial'],
  ['space-ibm', 'Space Grotesk', 'IBM Plex Sans', 'fontStyleTechnical'],
  ['playfair-source', 'Playfair Display', 'Source Sans 3', 'fontStyleBroadsheet'],
  ['baskerville-inter', 'Libre Baskerville', 'Inter', 'fontStyleExecutive'],
  ['montserrat-lato', 'Montserrat', 'Lato', 'fontStyleStudio'],
];

export function buildQuickFontPairings(t: Translator): QuickFontPairing[] {
  return QUICK_FONT_PAIRING_SPECS.map(([id, headingFont, bodyFont, styleKey]) => ({
    id,
    label: `${headingFont} + ${bodyFont} (${t(`templates.aiStudio.${styleKey}`)})`,
    headingFont,
    bodyFont,
  }));
}

export function detectDensity(design: CVDesignConfig): DensityLevel {
  if (design.layout.marginsMm.top <= 11 || design.typography.fontSizePt <= 9.4) {
    return 'compact';
  }
  if (design.layout.marginsMm.top >= 16 || design.typography.fontSizePt >= 10.1) {
    return 'airy';
  }
  return 'balanced';
}

export function applyDensityTweaks(
  design: CVDesignConfig,
  density: DensityLevel,
): CVDesignConfig {
  if (density === 'compact') {
    return {
      ...design,
      layout: {
        ...design.layout,
        marginsMm: { top: 11, right: 11, bottom: 11, left: 11 },
        sectionSpacingPx: 11,
        elementSpacingPx: 5,
      },
      typography: {
        ...design.typography,
        fontSizePt: 9.2,
        lineHeight: 1.35,
      },
    };
  }
  if (density === 'airy') {
    return {
      ...design,
      layout: {
        ...design.layout,
        marginsMm: { top: 16, right: 16, bottom: 16, left: 16 },
        sectionSpacingPx: 18,
        elementSpacingPx: 9,
      },
      typography: {
        ...design.typography,
        fontSizePt: 10.2,
        lineHeight: 1.48,
      },
    };
  }
  return {
    ...design,
    layout: {
      ...design.layout,
      marginsMm: { top: 14, right: 14, bottom: 14, left: 14 },
      sectionSpacingPx: 14,
      elementSpacingPx: 7,
    },
    typography: {
      ...design.typography,
      fontSizePt: 9.8,
      lineHeight: 1.42,
    },
  };
}

export function findActivePalette(
  draft: GeneratedTemplateDraft | null,
  selectedPaletteId: string | null,
): CVColorPalettePreset | null {
  if (!draft) return null;
  if (selectedPaletteId) {
    return CV_COLOR_PALETTES.find((p) => p.id === selectedPaletteId) ?? null;
  }
  const curPrimary = draft.designConfig.colors.primary.toUpperCase();
  const curAccent = draft.designConfig.colors.accent.toUpperCase();
  return (
    CV_COLOR_PALETTES.find(
      (p) =>
        p.primary.toUpperCase() === curPrimary &&
        p.accent.toUpperCase() === curAccent,
    ) ?? null
  );
}
