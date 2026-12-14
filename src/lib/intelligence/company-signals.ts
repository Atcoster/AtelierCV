import { CompanyIntelligenceSchema } from '@/types';
import { createEmptyVisualHints, type CompanyAnalysisResult } from './company-types';

export function inferIndustryFromText(text: string): string {
  if (/\b(fintech|bank|treasury|payment|trading|insurance|financial)\b/i.test(text)) {
    return 'Enterprise Fintech & Financial Services';
  }
  if (/\b(publish|editorial|typography|magazine|media|content platform)\b/i.test(text)) {
    return 'Digital Publishing & Media Technology';
  }
  if (/\b(health|clinical|medical|biotech|pharma|diagnostics)\b/i.test(text)) {
    return 'Healthcare & Life Sciences';
  }
  if (/\b(ai|machine learning|analytics|data|cloud|software|developer|saas)\b/i.test(text)) {
    return 'Software & Technology';
  }
  if (/\b(design|studio|creative|brand|agency|architecture)\b/i.test(text)) {
    return 'Design & Creative Studio';
  }
  if (/\b(university|research|institute|academic|science)\b/i.test(text)) {
    return 'Academic & Research';
  }
  return 'General Commercial / Services';
}

export function inferToneRecommendation(text: string, industry: string): string {
  if (/Fintech|Financial|Academic/i.test(industry)) {
    return 'Structured, precise, evidence-led, and compliance-confident.';
  }
  if (/Design|Creative|Publishing/i.test(industry)) {
    return 'Editorial, clear, craft-focused, and free of generic corporate buzzwords.';
  }
  if (/\b(developer|engineering|infrastructure|open source|api)\b/i.test(text)) {
    return 'Direct, technical-first, outcome-oriented, and concise.';
  }
  return 'Clear, measured, professional, and grounded in concrete results.';
}

export function extractCultureSignals(metaDesc: string, combinedContext: string): string[] {
  const cultureSignals: string[] = [];
  if (metaDesc) {
    cultureSignals.push(`Public positioning: "${metaDesc.slice(0, 180)}"`);
  }
  if (/\bopen[- ]source\b/i.test(combinedContext)) {
    cultureSignals.push('Public site references open-source engineering.');
  }
  if (/\baccessibility|wcag|inclusive\b/i.test(combinedContext)) {
    cultureSignals.push('Public site emphasizes accessibility or inclusive design.');
  }
  if (/\benterprise|security|compliance|soc\s*2|iso\b/i.test(combinedContext)) {
    cultureSignals.push('Public site highlights enterprise reliability and security.');
  }
  if (cultureSignals.length === 0) {
    cultureSignals.push(
      'Limited explicit culture statements found on the public homepage; avoid assuming unverified values.',
    );
  }
  return cultureSignals;
}

export function buildFallbackCompanyResult(params: {
  companyName: string;
  jobDescriptionHint: string;
  stageOrScale: string;
  cultureSignal: string;
  interviewFocusAreas: string[];
  sourceUrl: string | null;
  summary: string;
}): CompanyAnalysisResult {
  const industry = inferIndustryFromText(params.jobDescriptionHint);
  return {
    intel: CompanyIntelligenceSchema.parse({
      companyName: params.companyName,
      industry,
      stageOrScale: params.stageOrScale,
      cultureSignals: [params.cultureSignal],
      valuesAndTraits: [],
      toneRecommendation: inferToneRecommendation(params.jobDescriptionHint, industry),
      interviewFocusAreas: params.interviewFocusAreas,
      researchConfidence: 'low',
      sourceUrl: params.sourceUrl,
      summary: params.summary,
    }),
    visualHints: createEmptyVisualHints(),
  };
}
