export type CVColorPaletteGroup =
  | 'archival'
  | 'botanical'
  | 'ocean'
  | 'editorial'
  | 'luxe'
  | 'bold';

export interface CVColorPalettePreset {
  id: string;
  label: string;
  group: CVColorPaletteGroup;
  primary: string;
  accent: string;
  headings: string;
  body: string;
  secondary: string;
  muted: string;
  background: string;
  surface: string;
  borders: string;
  dividers: string;
}

export interface CVColorPaletteGroupMeta {
  id: CVColorPaletteGroup;
  label: string;
  description: string;
}

export const CV_COLOR_PALETTE_GROUPS: CVColorPaletteGroupMeta[] = [
  {
    id: 'archival',
    label: 'Archival & Ink',
    description: 'Timeless letterpress inks, deep forest neutrals, and warm brass tones.',
  },
  {
    id: 'botanical',
    label: 'Botanical & Jewel',
    description: 'Deep emerald, alpine pine, sage, olive, and jewel-toned peacock teals.',
  },
  {
    id: 'ocean',
    label: 'Ocean & Sapphire',
    description: 'Executive navy, royal cobalt, arctic steel, and maritime blues.',
  },
  {
    id: 'editorial',
    label: 'Editorial & Warmth',
    description: 'Oxblood, terracotta linen, bordeaux, burnt sienna, and copper clay.',
  },
  {
    id: 'luxe',
    label: 'Luxe & Studio',
    description: 'Velvet plum, amethyst slate, indigo amber, rose quartz, and mahogany gold.',
  },
  {
    id: 'bold',
    label: 'Modern & Bold',
    description: 'High-impact coral, crimson editorial, petrol mint, and crisp architectural neutrals.',
  },
];
