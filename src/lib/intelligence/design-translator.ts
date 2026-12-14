import {
  DesignRecommendationSchema,
  type CompanyIntelligence,
  type DesignRecommendation,
  type JobAnalysisPayload,
} from '@/types';
import type { CompanySiteVisualHints } from './company-types';
import {
  CANONICAL_PRESETS,
  mapHintedFontToSupported,
  selectPresetForRole,
} from './design-presets';

export interface ExtendedDesignRecommendation extends DesignRecommendation {
  suggestedColors: {
    primary: string;
    secondary: string;
    accent: string;
    headings: string;
  };
  suggestedFonts: {
    headingFont: string;
    bodyFont: string;
    monoFont: string;
  };
}

/** Translates company intelligence, visual hints, and job analysis into a print-ready template & palette recommendation. */
export function translateDesignRecommendation(input: {
  companyIntel?: CompanyIntelligence | null;
  visualHints?: CompanySiteVisualHints | null;
  jobAnalysis?: JobAnalysisPayload | null;
  industry?: string;
}): ExtendedDesignRecommendation {
  const industry = (input.industry || input.companyIntel?.industry || '').toLowerCase();
  const seniority = (input.jobAnalysis?.seniority || '').toLowerCase();

  const { recommendedId, alternatives, sectionPriorityOrder } = selectPresetForRole(
    industry,
    seniority,
  );
  const preset = CANONICAL_PRESETS[recommendedId] ?? CANONICAL_PRESETS['editorial-classic']!;
  const primary = input.visualHints?.primaryHex ?? preset.primary;
  const secondary = input.visualHints?.secondaryHex ?? '#4A463F';
  const accent = input.visualHints?.primaryHex ?? preset.accent;
  const suggestedFonts = mapHintedFontToSupported(
    input.visualHints?.fontFamilyHints ?? [],
    preset.headingFont,
    preset.bodyFont,
  );

  const rationaleParts = [
    `Selected "${preset.id}" (${preset.blueprint}) to fit ${input.companyIntel?.industry || 'your target industry'}`,
  ];
  if (seniority) {
    rationaleParts.push(`and ${seniority} positioning`);
  }
  if (input.visualHints?.primaryHex) {
    rationaleParts.push(
      `with a company-inspired accent (${input.visualHints.primaryHex}) while preserving clean print contrast`,
    );
  }

  const base = DesignRecommendationSchema.parse({
    recommendedTemplateId: preset.id,
    alternativeTemplateIds: alternatives,
    recommendedBlueprint: preset.blueprint,
    recommendedPalette: {
      primary,
      accent,
      headings: preset.headings,
    },
    recommendedPhotoFrame: preset.photoFrame,
    atsStrictness: preset.atsStrictness,
    rationale: `${rationaleParts.join(' ')}.`,
    sectionPriorityOrder,
  });

  return {
    ...base,
    suggestedColors: {
      primary,
      secondary,
      accent,
      headings: preset.headings,
    },
    suggestedFonts,
  };
}
