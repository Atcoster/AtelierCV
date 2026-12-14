import type { CVDesignConfig } from '@/types';
import { getEditorialPaletteColors } from './palettes-and-fonts';

export interface QuickDesignPreset {
  id: string;
  label: string;
  description: string;
  apply: (design: CVDesignConfig) => CVDesignConfig;
}

export const QUICK_DESIGN_PRESETS: QuickDesignPreset[] = [
  {
    id: 'editorial-breathable',
    label: 'Editorial Print',
    description: 'Newsreader headings, generous 16mm margins, forest ink.',
    apply: (d) => ({
      ...d,
      typography: {
        ...d.typography,
        headingFont: 'Newsreader',
        bodyFont: 'Plus Jakarta Sans',
        fontSizePt: 10,
        lineHeight: 1.45,
      },
      layout: {
        ...d.layout,
        marginsMm: { top: 16, right: 16, bottom: 16, left: 16 },
        sectionSpacingPx: 18,
      },
      colors: getEditorialPaletteColors('archival-forest'),
    }),
  },
  {
    id: 'compact-one-page',
    label: 'Compact One-Page',
    description: 'Tighter 10mm margins and 9.5pt type to fit dense histories.',
    apply: (d) => ({
      ...d,
      typography: {
        ...d.typography,
        fontSizePt: 9.5,
        lineHeight: 1.32,
      },
      layout: {
        ...d.layout,
        marginsMm: { top: 10, right: 11, bottom: 10, left: 11 },
        sectionSpacingPx: 11,
        elementSpacingPx: 5,
      },
    }),
  },
  {
    id: 'executive-slate',
    label: 'Executive Authority',
    description: 'Playfair Display + IBM Plex Sans with institutional navy ink.',
    apply: (d) => ({
      ...d,
      typography: {
        ...d.typography,
        headingFont: 'Playfair Display',
        bodyFont: 'IBM Plex Sans',
        fontSizePt: 10,
        headingScale: 1.45,
        lineHeight: 1.42,
      },
      colors: getEditorialPaletteColors('prussian-blue'),
    }),
  },
  {
    id: 'technical-grid',
    label: 'Technical Spec',
    description: 'Space Grotesk + Inter + JetBrains Mono with crisp cobalt rules.',
    apply: (d) => ({
      ...d,
      typography: {
        ...d.typography,
        headingFont: 'Space Grotesk',
        bodyFont: 'Inter',
        monoFont: 'JetBrains Mono',
        fontSizePt: 9.5,
        lineHeight: 1.38,
      },
      colors: getEditorialPaletteColors('royal-cobalt'),
    }),
  },
];
