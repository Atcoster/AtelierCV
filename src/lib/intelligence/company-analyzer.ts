import { CompanyIntelligenceSchema } from '@/types';
import {
  assertSafeExternalUrl,
  fetchExternalSafe,
  SsrfBlockedError,
  sanitizePlainText,
  stripHtmlTags,
} from '@/lib/security';
import { extractVisualHintsFromHtml } from './company-css-extractor';
import {
  buildFallbackCompanyResult,
  extractCultureSignals,
  inferIndustryFromText,
  inferToneRecommendation,
} from './company-signals';
import type { CompanyAnalysisResult, CompanySiteVisualHints } from './company-types';

export type { CompanyAnalysisResult, CompanySiteVisualHints };

/** Inspects a company's public homepage (with SSRF guards) to extract verified metadata and visual hints. */
export async function analyzeCompanyWebsite(input: {
  companyName: string;
  companyUrl?: string | null;
  jobDescriptionHint?: string;
}): Promise<CompanyAnalysisResult> {
  const companyName = input.companyName.trim() || 'Target Company';
  const hint = input.jobDescriptionHint ?? '';

  if (!input.companyUrl?.trim()) {
    return buildFallbackCompanyResult({
      companyName,
      jobDescriptionHint: hint,
      stageOrScale: 'Not verified (no company website provided)',
      cultureSignal:
        'Culture and values not verified from an external website — inferred tone only from job posting.',
      interviewFocusAreas: [
        'Role-specific problem solving grounded in your verified projects',
        'Cross-functional collaboration and measurable delivery',
      ],
      sourceUrl: null,
      summary: `No public company URL was provided for ${companyName}. Tone guidance is based on the job description alone without fabricating company traits.`,
    });
  }

  const safeUrl = await assertSafeExternalUrl(input.companyUrl.trim());
  const sourceUrl = safeUrl.toString();

  try {
    const res = await fetchExternalSafe(sourceUrl, {
      timeoutMs: 9000,
      maxBytes: 2 * 1024 * 1024,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AtelierCV-CompanyAnalyzer/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    if (!res.ok) {
      return buildFallbackCompanyResult({
        companyName,
        jobDescriptionHint: hint,
        stageOrScale: `Website returned HTTP ${res.status} (unverified)`,
        cultureSignal: `Public website returned HTTP ${res.status}; company culture signals could not be verified.`,
        interviewFocusAreas: ['Core role competencies and verified project outcomes'],
        sourceUrl,
        summary: `Could not retrieve public metadata from ${sourceUrl} (HTTP ${res.status}). No unverified company claims were generated.`,
      });
    }

    const html = res.text;
    const finalPageUrl = res.url || sourceUrl;
    const visualHints = await extractVisualHintsFromHtml(html, finalPageUrl, sourceUrl);
    const bodyText = sanitizePlainText(stripHtmlTags(html), 10_000);
    const combinedContext = [
      visualHints.pageTitle,
      visualHints.metaDescription,
      bodyText.slice(0, 3000),
      hint,
    ].join(' ');
    const industry = inferIndustryFromText(combinedContext);
    const cultureSignals = extractCultureSignals(visualHints.metaDescription, combinedContext);

    const intel = CompanyIntelligenceSchema.parse({
      companyName,
      industry,
      stageOrScale: 'Observed from public site metadata',
      cultureSignals,
      valuesAndTraits: [], // Never invent unverified company values
      toneRecommendation: inferToneRecommendation(combinedContext, industry),
      interviewFocusAreas: [
        'Alignment with public product domain and customer needs',
        'Concrete examples of past delivery and measurable outcomes',
      ],
      researchConfidence:
        visualHints.metaDescription || bodyText.length > 400 ? 'medium' : 'low',
      sourceUrl,
      summary:
        visualHints.metaDescription ||
        `Public metadata retrieved from ${safeUrl.hostname}. Brand colors/fonts were inspected without fabricating unverified cultural traits.`,
    });

    return { intel, visualHints };
  } catch (err) {
    if (err instanceof SsrfBlockedError) {
      throw err;
    }
    return buildFallbackCompanyResult({
      companyName,
      jobDescriptionHint: hint,
      stageOrScale: 'Website unreachable (unverified)',
      cultureSignal:
        'Could not connect to the company website; no unverified company claims were generated.',
      interviewFocusAreas: ['Verified technical/domain evidence matching the job requirements'],
      sourceUrl,
      summary: `Could not reach ${safeUrl.hostname}. Returning conservative, unfabricated guidance.`,
    });
  }
}
