import type { CompanyIntelligence } from '@/types';

export interface CompanySiteVisualHints {
  faviconUrl: string | null;
  logoMetadataUrl: string | null; // Metadata reference ONLY — never auto-applied onto CV
  primaryHex: string | null;
  secondaryHex: string | null;
  extractedHexTokens: string[];
  fontFamilyHints: string[];
  pageTitle: string;
  metaDescription: string;
}

export interface CompanyAnalysisResult {
  intel: CompanyIntelligence;
  visualHints: CompanySiteVisualHints;
}

export function createEmptyVisualHints(): CompanySiteVisualHints {
  return {
    faviconUrl: null,
    logoMetadataUrl: null,
    primaryHex: null,
    secondaryHex: null,
    extractedHexTokens: [],
    fontFamilyHints: [],
    pageTitle: '',
    metaDescription: '',
  };
}
