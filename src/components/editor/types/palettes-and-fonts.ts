import {
  CV_COLOR_PALETTE_GROUPS,
  CV_COLOR_PALETTES,
  type CVColorPaletteGroup,
} from '@/lib/templates';
import type { CVDesignConfig } from '@/types';

export interface EditorialPalettePreset {
  id: string;
  name: string;
  group: CVColorPaletteGroup;
  description: string;
  colors: CVDesignConfig['colors'];
}

const PALETTE_GROUP_DESCRIPTION_MAP: Record<CVColorPaletteGroup, string> =
  Object.fromEntries(
    CV_COLOR_PALETTE_GROUPS.map((g) => [g.id, g.description]),
  ) as Record<CVColorPaletteGroup, string>;

export const EDITORIAL_PALETTES: EditorialPalettePreset[] = CV_COLOR_PALETTES.map(
  (palette) => ({
    id: palette.id,
    name: palette.label,
    group: palette.group,
    description: PALETTE_GROUP_DESCRIPTION_MAP[palette.group],
    colors: {
      background: palette.background,
      surface: palette.surface,
      primary: palette.primary,
      secondary: palette.secondary,
      accent: palette.accent,
      headings: palette.headings,
      body: palette.body,
      muted: palette.muted,
      borders: palette.borders,
      dividers: palette.dividers,
    },
  }),
);

export function getEditorialPaletteColors(id: string): CVDesignConfig['colors'] {
  return (
    EDITORIAL_PALETTES.find((p) => p.id === id)?.colors ??
    EDITORIAL_PALETTES[0]!.colors
  );
}

export interface FontPairingPreset {
  id: string;
  name: string;
  description: string;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
}

export const FONT_PAIRING_PRESETS: FontPairingPreset[] = [
  {
    id: 'editorial-serif',
    name: 'Editorial Serif',
    description: 'Newsreader + Plus Jakarta Sans',
    headingFont: 'Newsreader',
    bodyFont: 'Plus Jakarta Sans',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'modern-geometric',
    name: 'Modern Geometric',
    description: 'Montserrat + Lato',
    headingFont: 'Montserrat',
    bodyFont: 'Lato',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'corporate-classic',
    name: 'Corporate Classic',
    description: 'Merriweather + Source Sans 3',
    headingFont: 'Merriweather',
    bodyFont: 'Source Sans 3',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'executive-prestige',
    name: 'Executive Prestige',
    description: 'Playfair Display + IBM Plex Sans',
    headingFont: 'Playfair Display',
    bodyFont: 'IBM Plex Sans',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'creative-studio',
    name: 'Creative Studio',
    description: 'Raleway + Roboto',
    headingFont: 'Raleway',
    bodyFont: 'Roboto',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'technical-spec',
    name: 'Technical Spec',
    description: 'Space Grotesk + Inter',
    headingFont: 'Space Grotesk',
    bodyFont: 'Inter',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'classic-humanist',
    name: 'Classic Humanist',
    description: 'Lora + DM Sans',
    headingFont: 'Lora',
    bodyFont: 'DM Sans',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'literary-baskerville',
    name: 'Literary Folio',
    description: 'Libre Baskerville + Plus Jakarta Sans',
    headingFont: 'Libre Baskerville',
    bodyFont: 'Plus Jakarta Sans',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'artisan-serif',
    name: 'Artisan Serif',
    description: 'Fraunces + Manrope',
    headingFont: 'Fraunces',
    bodyFont: 'Manrope',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'avant-studio',
    name: 'Avant Studio',
    description: 'Syne + Outfit',
    headingFont: 'Syne',
    bodyFont: 'Outfit',
    monoFont: 'Fira Code',
  },
  {
    id: 'neo-grotesque',
    name: 'Neo Grotesque',
    description: 'Bricolage Grotesque + Inter',
    headingFont: 'Bricolage Grotesque',
    bodyFont: 'Inter',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'atelier-classic',
    name: 'Atelier Classic',
    description: 'Cormorant Garamond + Plus Jakarta Sans',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Plus Jakarta Sans',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'vogue-editorial',
    name: 'High-Fashion Serif',
    description: 'Bodoni Moda + Work Sans',
    headingFont: 'Bodoni Moda',
    bodyFont: 'Work Sans',
    monoFont: 'JetBrains Mono',
  },
  {
    id: 'nordic-tech',
    name: 'Nordic Precision',
    description: 'Sora + Figtree',
    headingFont: 'Sora',
    bodyFont: 'Figtree',
    monoFont: 'Fira Code',
  },
];
