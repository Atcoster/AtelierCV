import type { LayoutBlueprint, PhotoFrameStyle } from '@/types';

export interface CanonicalTemplatePreset {
  id: string;
  blueprint: LayoutBlueprint;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
  primary: string;
  accent: string;
  headings: string;
  photoFrame: PhotoFrameStyle;
  atsStrictness: 'strict' | 'balanced' | 'visual';
}

export const CANONICAL_PRESETS: Record<string, CanonicalTemplatePreset> = {
  'editorial-classic': {
    id: 'editorial-classic',
    blueprint: 'single-column',
    headingFont: 'Newsreader',
    bodyFont: 'Plus Jakarta Sans',
    monoFont: 'JetBrains Mono',
    primary: '#1B4332',
    accent: '#1B4332',
    headings: '#181613',
    photoFrame: 'none',
    atsStrictness: 'strict',
  },
  'executive-slate': {
    id: 'executive-slate',
    blueprint: 'executive-split',
    headingFont: 'Libre Baskerville',
    bodyFont: 'Inter',
    monoFont: 'JetBrains Mono',
    primary: '#1E293B',
    accent: '#1B4332',
    headings: '#0F172A',
    photoFrame: 'compact-headshot',
    atsStrictness: 'balanced',
  },
  'technical-folio': {
    id: 'technical-folio',
    blueprint: 'two-column-left',
    headingFont: 'Space Grotesk',
    bodyFont: 'IBM Plex Sans',
    monoFont: 'JetBrains Mono',
    primary: '#1B4332',
    accent: '#0F766E',
    headings: '#181613',
    photoFrame: 'none',
    atsStrictness: 'balanced',
  },
  'minimal-letterpress': {
    id: 'minimal-letterpress',
    blueprint: 'minimal-letterpress',
    headingFont: 'Lora',
    bodyFont: 'Source Sans 3',
    monoFont: 'JetBrains Mono',
    primary: '#292524',
    accent: '#1B4332',
    headings: '#181613',
    photoFrame: 'none',
    atsStrictness: 'strict',
  },
  'creative-atelier': {
    id: 'creative-atelier',
    blueprint: 'editorial-grid',
    headingFont: 'Playfair Display',
    bodyFont: 'DM Sans',
    monoFont: 'JetBrains Mono',
    primary: '#7C2D12',
    accent: '#1B4332',
    headings: '#181613',
    photoFrame: 'editorial-portrait',
    atsStrictness: 'visual',
  },
  'modern-split': {
    id: 'modern-split',
    blueprint: 'two-column-right',
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'Inter',
    monoFont: 'JetBrains Mono',
    primary: '#1D4ED8',
    accent: '#1E40AF',
    headings: '#0F172A',
    photoFrame: 'rounded',
    atsStrictness: 'balanced',
  },
  'academic-ledger': {
    id: 'academic-ledger',
    blueprint: 'single-column',
    headingFont: 'Merriweather',
    bodyFont: 'Source Sans 3',
    monoFont: 'JetBrains Mono',
    primary: '#1E3A8A',
    accent: '#1E3A8A',
    headings: '#181613',
    photoFrame: 'none',
    atsStrictness: 'strict',
  },
};

export function mapHintedFontToSupported(
  hints: string[],
  fallbackHeading: string,
  fallbackBody: string,
) {
  const joined = hints.join(' ').toLowerCase();
  let headingFont = fallbackHeading;
  let bodyFont = fallbackBody;

  if (joined.includes('playfair')) headingFont = 'Playfair Display';
  else if (joined.includes('newsreader')) headingFont = 'Newsreader';
  else if (joined.includes('lora')) headingFont = 'Lora';
  else if (joined.includes('merriweather')) headingFont = 'Merriweather';
  else if (joined.includes('baskerville')) headingFont = 'Libre Baskerville';
  else if (joined.includes('space grotesk')) headingFont = 'Space Grotesk';

  if (joined.includes('inter')) bodyFont = 'Inter';
  else if (joined.includes('ibm plex')) bodyFont = 'IBM Plex Sans';
  else if (joined.includes('dm sans')) bodyFont = 'DM Sans';
  else if (joined.includes('source sans')) bodyFont = 'Source Sans 3';
  else if (joined.includes('jakarta')) bodyFont = 'Plus Jakarta Sans';

  return { headingFont, bodyFont, monoFont: 'JetBrains Mono' };
}

export function selectPresetForRole(industry: string, seniority: string) {
  if (/executive|director|vp|principal/.test(seniority) || /fintech|financial|consulting|enterprise/.test(industry)) {
    return {
      recommendedId: 'executive-slate',
      alternatives: ['editorial-classic', 'minimal-letterpress'],
      sectionPriorityOrder: ['summary', 'workExperience', 'skills', 'certifications', 'education', 'projects'],
    };
  }
  if (/software|tech|data|ai|engineering/.test(industry)) {
    return {
      recommendedId: 'technical-folio',
      alternatives: ['editorial-classic', 'modern-split'],
      sectionPriorityOrder: ['summary', 'workExperience', 'projects', 'skills', 'education', 'certifications'],
    };
  }
  if (/design|creative|studio|brand/.test(industry)) {
    return {
      recommendedId: 'creative-atelier',
      alternatives: ['editorial-classic', 'modern-split'],
      sectionPriorityOrder: ['summary', 'projects', 'workExperience', 'skills', 'education'],
    };
  }
  if (/academic|research|science|biotech|health/.test(industry)) {
    return {
      recommendedId: 'academic-ledger',
      alternatives: ['editorial-classic', 'minimal-letterpress'],
      sectionPriorityOrder: ['summary', 'education', 'workExperience', 'additionalSections', 'projects', 'skills'],
    };
  }
  return {
    recommendedId: 'editorial-classic',
    alternatives: ['minimal-letterpress', 'executive-slate'],
    sectionPriorityOrder: ['summary', 'workExperience', 'skills', 'projects', 'education', 'certifications'],
  };
}
