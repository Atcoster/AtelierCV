import { CV_FONT_MAP } from '@/lib/fonts';
import type { CVColorPaletteGroup } from '@/lib/templates';
import type {
  CVDesignConfig,
  CVVisibilityConfig,
  LayoutBlueprint,
} from '@/types';

export const FONT_OPTIONS = Object.keys(CV_FONT_MAP).map((font) => ({
  value: font,
  label: font,
}));

export const DEFAULT_VISIBILITY: CVVisibilityConfig = {
  showHeadline: true,
  showEmail: true,
  showPhone: true,
  showLocation: true,
  showLinks: true,
  showDecorations: true,
  showSkillMeters: true,
  showLanguageMeters: true,
};

export const HEADER_VISIBILITY_FIELDS: Array<{
  key: 'showHeadline' | 'showEmail' | 'showPhone' | 'showLocation' | 'showLinks';
  labelKey: string;
}> = [
  { key: 'showHeadline', labelKey: 'editor.visHeadline' },
  { key: 'showEmail', labelKey: 'editor.visEmail' },
  { key: 'showPhone', labelKey: 'editor.visPhone' },
  { key: 'showLocation', labelKey: 'editor.visLocation' },
  { key: 'showLinks', labelKey: 'editor.visLinks' },
];

export const PALETTE_GROUP_LABEL_KEYS: Record<CVColorPaletteGroup, string> = {
  archival: 'editor.palGroupArchival',
  botanical: 'editor.palGroupBotanical',
  ocean: 'editor.palGroupOcean',
  editorial: 'editor.palGroupEditorial',
  luxe: 'editor.palGroupLuxe',
  bold: 'editor.palGroupBold',
};

export const QUICK_PRESET_KEYS: Record<string, { labelKey: string; descKey: string }> = {
  'editorial-breathable': {
    labelKey: 'editor.presetEditorialLabel',
    descKey: 'editor.presetEditorialDesc',
  },
  'compact-one-page': {
    labelKey: 'editor.presetCompactLabel',
    descKey: 'editor.presetCompactDesc',
  },
  'executive-slate': {
    labelKey: 'editor.presetExecutiveLabel',
    descKey: 'editor.presetExecutiveDesc',
  },
  'technical-grid': {
    labelKey: 'editor.presetTechnicalLabel',
    descKey: 'editor.presetTechnicalDesc',
  },
};

export const FONT_PAIR_KEYS: Record<string, string> = {
  'editorial-serif': 'editor.fontPairEditorialSerif',
  'modern-geometric': 'editor.fontPairModernGeometric',
  'corporate-classic': 'editor.fontPairCorporateClassic',
  'executive-prestige': 'editor.fontPairExecutivePrestige',
  'creative-studio': 'editor.fontPairCreativeStudio',
  'technical-spec': 'editor.fontPairTechnicalSpec',
  'classic-humanist': 'editor.fontPairClassicHumanist',
  'literary-baskerville': 'editor.fontPairLiteraryBaskerville',
  'artisan-serif': 'editor.fontPairArtisanSerif',
  'avant-studio': 'editor.fontPairAvantStudio',
  'neo-grotesque': 'editor.fontPairNeoGrotesque',
  'atelier-classic': 'editor.fontPairAtelierClassic',
  'vogue-editorial': 'editor.fontPairVogueEditorial',
  'nordic-tech': 'editor.fontPairNordicTech',
};

export const BLUEPRINT_LABEL_KEYS: Record<LayoutBlueprint, string> = {
  'single-column': 'editor.bpSingleColumn',
  'two-column-left': 'editor.bpTwoColumnLeft',
  'two-column-right': 'editor.bpTwoColumnRight',
  'executive-split': 'editor.bpExecutiveSplit',
  'editorial-grid': 'editor.bpEditorialGrid',
  'compact-atlas': 'editor.bpCompactAtlas',
  'timeline-folio': 'editor.bpTimelineFolio',
  'minimal-letterpress': 'editor.bpMinimalLetterpress',
};

export const COLOR_FIELDS: Array<{ key: keyof CVDesignConfig['colors']; labelKey: string }> = [
  { key: 'primary', labelKey: 'editor.colorPrimary' },
  { key: 'accent', labelKey: 'editor.colorAccent' },
  { key: 'headings', labelKey: 'editor.colorHeadings' },
  { key: 'body', labelKey: 'editor.colorBody' },
  { key: 'secondary', labelKey: 'editor.colorSecondary' },
  { key: 'muted', labelKey: 'editor.colorMuted' },
  { key: 'background', labelKey: 'editor.colorBackground' },
  { key: 'surface', labelKey: 'editor.colorSurface' },
  { key: 'borders', labelKey: 'editor.colorBorders' },
  { key: 'dividers', labelKey: 'editor.colorDividers' },
];
