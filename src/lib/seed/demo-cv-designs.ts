import { type CVDesignConfig, CVDesignConfigSchema } from '@/types';

export interface DemoCvDesigns {
  editorial: CVDesignConfig;
  executive: CVDesignConfig;
  technical: CVDesignConfig;
}

export function buildDemoCvDesigns(): DemoCvDesigns {
  const editorial = CVDesignConfigSchema.parse({
    templateId: 'editorial-classic',
    layout: {
      blueprint: 'single-column',
      columns: 1,
      columnWidth: { mainPercent: 100, sidebarPercent: 0 },
      headerPosition: 'top-full',
      sidebarPosition: 'none',
    },
    typography: {
      headingFont: 'Newsreader',
      bodyFont: 'Plus Jakarta Sans',
      monoFont: 'JetBrains Mono',
      fontSizePt: 10,
    },
    colors: {
      background: '#FFFFFF',
      surface: '#FAF9F6',
      primary: '#1B4332',
      secondary: '#4A463F',
      accent: '#1B4332',
      headings: '#181613',
      body: '#2B2823',
      muted: '#6E685F',
      borders: '#E5E1D8',
      dividers: '#D6D0C4',
    },
    paperSize: { format: 'A4', widthMm: 210, heightMm: 297 },
    atsFriendlyMode: true,
  });

  const executive = CVDesignConfigSchema.parse({
    templateId: 'executive-slate',
    layout: {
      blueprint: 'executive-split',
      columns: 2,
      columnWidth: { mainPercent: 68, sidebarPercent: 32 },
      headerPosition: 'top-split',
      sidebarPosition: 'right',
    },
    typography: {
      headingFont: 'Libre Baskerville',
      bodyFont: 'Inter',
      monoFont: 'JetBrains Mono',
      fontSizePt: 9.8,
    },
    colors: {
      background: '#FFFFFF',
      surface: '#F4F2EE',
      primary: '#1E293B',
      secondary: '#475569',
      accent: '#1B4332',
      headings: '#0F172A',
      body: '#1E293B',
      muted: '#64748B',
      borders: '#CBD5E1',
      dividers: '#E2E8F0',
    },
    paperSize: { format: 'A4', widthMm: 210, heightMm: 297 },
  });

  const technical = CVDesignConfigSchema.parse({
    templateId: 'technical-folio',
    layout: {
      blueprint: 'two-column-left',
      columns: 2,
      columnWidth: { mainPercent: 67, sidebarPercent: 33 },
      headerPosition: 'top-full',
      sidebarPosition: 'left',
    },
    typography: {
      headingFont: 'Space Grotesk',
      bodyFont: 'IBM Plex Sans',
      monoFont: 'JetBrains Mono',
      fontSizePt: 9.5,
    },
    colors: {
      background: '#FFFFFF',
      surface: '#FAF9F6',
      primary: '#1B4332',
      secondary: '#4A463F',
      accent: '#1B4332',
      headings: '#181613',
      body: '#2B2823',
      muted: '#6E685F',
      borders: '#E5E1D8',
      dividers: '#D6D0C4',
    },
    paperSize: { format: 'Letter', widthMm: 215.9, heightMm: 279.4 },
  });

  return { editorial, executive, technical };
}
