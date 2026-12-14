export interface ColorPalettePreset {
  label: string;
  primary: string;
  accent: string;
  surface: string;
  headings: string;
  body: string;
  muted: string;
  borders: string;
  dividers: string;
}

export const COLOR_PRESETS: Array<{ keywords: RegExp; palette: ColorPalettePreset }> = [
  {
    keywords: /\b(forest|emerald|pine|sage|green|olive)\b/i,
    palette: {
      label: 'Forest',
      primary: '#1B4332',
      accent: '#15803D',
      surface: '#F2F7F4',
      headings: '#12261D',
      body: '#26302B',
      muted: '#5D6B63',
      borders: '#D5E3DB',
      dividers: '#C5D6CC',
    },
  },
  {
    keywords: /\b(navy|boardroom|royal|cobalt|blue|sapphire|marine)\b/i,
    palette: {
      label: 'Navy',
      primary: '#0F2744',
      accent: '#1D4ED8',
      surface: '#F1F5F9',
      headings: '#0B1D33',
      body: '#1E293B',
      muted: '#64748B',
      borders: '#CBD5E1',
      dividers: '#D6DFE8',
    },
  },
  {
    keywords: /\b(burgundy|oxblood|wine|maroon|crimson|ruby|claret|red)\b/i,
    palette: {
      label: 'Oxblood',
      primary: '#6B1D2F',
      accent: '#9F1239',
      surface: '#FBF5F6',
      headings: '#2A1017',
      body: '#332428',
      muted: '#735B61',
      borders: '#E9D5DA',
      dividers: '#DFC3CA',
    },
  },
  {
    keywords: /\b(amber|gold|bronze|ochre|copper|terracotta|warm|sandstone)\b/i,
    palette: {
      label: 'Warm Amber',
      primary: '#78350F',
      accent: '#B45309',
      surface: '#FAF6F0',
      headings: '#1C1917',
      body: '#292524',
      muted: '#78716C',
      borders: '#E7DDD0',
      dividers: '#D6C8B8',
    },
  },
  {
    keywords: /\b(teal|cyan|ocean|aqua|clinical|medical)\b/i,
    palette: {
      label: 'Vital Teal',
      primary: '#0F4C5C',
      accent: '#0E7C94',
      surface: '#F0F9FB',
      headings: '#0C2D36',
      body: '#1F3A42',
      muted: '#5A7680',
      borders: '#CBE4EB',
      dividers: '#B9D8E0',
    },
  },
  {
    keywords: /\b(coral|orange|rust|sienna|vermilion)\b/i,
    palette: {
      label: 'Studio Coral',
      primary: '#9A3412',
      accent: '#C2410C',
      surface: '#FFF7F2',
      headings: '#241712',
      body: '#362620',
      muted: '#7A655D',
      borders: '#F0DCD2',
      dividers: '#E3C8BB',
    },
  },
  {
    keywords: /\b(plum|violet|purple|aubergine|indigo)\b/i,
    palette: {
      label: 'Deep Indigo',
      primary: '#3730A3',
      accent: '#4F46E5',
      surface: '#F4F4FD',
      headings: '#1E1B4B',
      body: '#2E2A4A',
      muted: '#646182',
      borders: '#DDDDF4',
      dividers: '#CBCBE8',
    },
  },
  {
    keywords: /\b(charcoal|monochrome|black|obsidian|graphite|noir|minimal|swiss)\b/i,
    palette: {
      label: 'Monochrome Ink',
      primary: '#18181B',
      accent: '#27272A',
      surface: '#F7F7F7',
      headings: '#09090B',
      body: '#27272A',
      muted: '#63636B',
      borders: '#E4E4E7',
      dividers: '#D4D4D8',
    },
  },
];
