import { CVDesignConfigSchema, type CVDesignConfig } from '@/types';
import { parseFontPairing } from './fonts';
import { COVER_LETTER_LAYOUT_MAP } from './layout-presets';
import { sanitizeHexColor, type CoverLetterTemplate } from './types';

/**
 * Maps a Cover Letter Template's layoutStyle, accentColor, and fontPairing onto
 * a validated CVDesignConfig so CoverLetterRenderer renders each template's
 * authentic visual masthead, sidebar, monogram, rules, palette, and typography.
 */
export function buildDesignConfigForCoverLetterTemplate(
  template: Pick<
    CoverLetterTemplate,
    'id' | 'layoutStyle' | 'accentColor' | 'fontPairing'
  >,
  baseDesign?: CVDesignConfig,
  accentOverride?: string,
): CVDesignConfig {
  const accent = sanitizeHexColor(accentOverride || template.accentColor, '#1B4332');
  const { headingFont, bodyFont } = parseFontPairing(template.fontPairing);
  const stylePreset =
    COVER_LETTER_LAYOUT_MAP[template.layoutStyle] ?? COVER_LETTER_LAYOUT_MAP.editorial;

  return CVDesignConfigSchema.parse({
    ...(baseDesign ?? {}),
    templateId: template.id,
    atsFriendlyMode: false,
    layout: {
      ...(baseDesign?.layout ?? {}),
      blueprint: stylePreset.blueprint,
      columns: stylePreset.columns,
      columnWidth: stylePreset.columnWidth,
      sidebarPosition: stylePreset.sidebarPosition,
      headerPosition: stylePreset.headerPosition,
      headerStyle: stylePreset.headerStyle,
      sidebarStyle: stylePreset.sidebarStyle,
      marginsMm: baseDesign?.layout?.marginsMm ?? { top: 16, right: 16, bottom: 16, left: 16 },
      premiumVariant: 'none',
    },
    typography: {
      ...(baseDesign?.typography ?? {}),
      headingFont,
      bodyFont,
      monoFont: baseDesign?.typography?.monoFont ?? 'JetBrains Mono',
      fontSizePt: baseDesign?.typography?.fontSizePt ?? 10.2,
      lineHeight: baseDesign?.typography?.lineHeight ?? 1.54,
    },
    colors: {
      ...(baseDesign?.colors ?? {}),
      primary: accent,
      accent,
      headings: '#181613',
      body: '#2C2824',
      secondary: '#524D45',
      muted: '#6E685F',
      background: '#FFFFFF',
      surface: '#F7F5F0',
      borders: '#E5E1D8',
      dividers: '#DCD6CB',
    },
    icons: {
      ...(baseDesign?.icons ?? {}),
      style: stylePreset.iconStyle,
      showContactIcons: stylePreset.showContactIcons,
      dividerStyle: stylePreset.dividerStyle,
    },
  });
}

/**
 * Mirrors the linked CV's exact typography, colors, paper size, and layout cues
 * for true 1:1 CV <-> Cover Letter visual pairing across all 51+ CV templates.
 */
export function buildMatchedCvCoverLetterDesign(
  cvDesign: CVDesignConfig,
  accentOverride?: string,
): CVDesignConfig {
  const nextAccent = accentOverride
    ? sanitizeHexColor(accentOverride, cvDesign.colors.accent)
    : cvDesign.colors.accent;
  const nextPrimary = accentOverride ? nextAccent : cvDesign.colors.primary;

  return CVDesignConfigSchema.parse({
    ...cvDesign,
    atsFriendlyMode: false,
    colors: {
      ...cvDesign.colors,
      primary: nextPrimary,
      accent: nextAccent,
    },
  });
}
