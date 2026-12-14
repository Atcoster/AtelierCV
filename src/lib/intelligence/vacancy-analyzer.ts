import type { CareerProfile } from '@/types';
import {
  extractVacancyFromHtml,
  extractVacancyHintsFromUrl,
  isLikelyBlockedHtml,
} from '@/lib/parsers/vacancy-extractor';
import {
  assertSafeExternalUrl,
  fetchExternalSafe,
  SsrfBlockedError,
  sanitizePlainText,
} from '@/lib/security';
import {
  assessJobAuthenticity,
  JOB_AUTHENTICITY_DISCLAIMER,
} from './vacancy-authenticity';
import { buildVacancyResult, type VacancyAnalysisResult } from './vacancy-builder';
import { extractFromHtml } from './vacancy-parser';

export type { VacancyAnalysisResult };
export { assessJobAuthenticity, JOB_AUTHENTICITY_DISCLAIMER };

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

const ALLOWED_CONTENT_TYPES = new Set([
  '',
  'text/html',
  'application/xhtml+xml',
  'text/plain',
]);

const BLOCKED_FETCH_WARNING =
  'This job page blocked automated reading or returned no readable description; paste the job text below.';

async function fetchVacancyFromUrl(
  sourceUrl: string,
  current: { titleHint: string; companyHint: string; locationHint: string },
): Promise<{
  titleHint: string;
  companyHint: string;
  locationHint: string;
  rawDescription?: string;
  fetchWarning?: string;
}> {
  let { titleHint, companyHint, locationHint } = current;
  const buildFallbackWarning = (fetchWarning: string) => {
    const hints = extractVacancyHintsFromUrl(sourceUrl);
    return {
      titleHint: titleHint || hints.roleTitle,
      companyHint: companyHint || hints.companyName,
      locationHint,
      fetchWarning,
    };
  };

  try {
    const res = await fetchExternalSafe(sourceUrl, {
      timeoutMs: 9000,
      maxBytes: 2 * 1024 * 1024,
      headers: BROWSER_HEADERS,
    });
    const contentType =
      (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!res.ok || !ALLOWED_CONTENT_TYPES.has(contentType)) {
      return buildFallbackWarning(BLOCKED_FETCH_WARNING);
    }

    const deterministic = extractVacancyFromHtml(res.text, sourceUrl);
    const extracted = extractFromHtml(res.text);
    if (isLikelyBlockedHtml(res.text, deterministic) || extracted.text.trim().length < 80) {
      return buildFallbackWarning(BLOCKED_FETCH_WARNING);
    }

    if (!titleHint) titleHint = extracted.titleHint || deterministic.roleTitle;
    if (!companyHint) companyHint = extracted.companyHint || deterministic.companyName;
    if (!locationHint) locationHint = extracted.locationHint || deterministic.location;

    return {
      titleHint,
      companyHint,
      locationHint,
      rawDescription: extracted.text,
    };
  } catch (err) {
    if (err instanceof SsrfBlockedError) {
      throw err;
    }
    return buildFallbackWarning(
      'Job URL could not be reached cleanly; analysis used pasted text and role hints.',
    );
  }
}

/** Fetches (with SSRF protection) and extracts structured requirements and authenticity signals from a vacancy. */
export async function analyzeVacancy(input: {
  jobUrl?: string;
  jobDescription?: string;
  jobTitle?: string;
  companyName?: string;
  profile?: CareerProfile | null;
}): Promise<VacancyAnalysisResult> {
  let rawDescription = sanitizePlainText(input.jobDescription ?? '', 30_000);
  let titleHint = input.jobTitle?.trim() ?? '';
  let companyHint = input.companyName?.trim() ?? '';
  let locationHint = '';
  let sourceUrl: string | null = null;
  let fetchWarning: string | undefined;

  if (input.jobUrl?.trim()) {
    const safeUrl = await assertSafeExternalUrl(input.jobUrl.trim());
    sourceUrl = safeUrl.toString();

    if (!rawDescription || rawDescription.length < 60) {
      const fetched = await fetchVacancyFromUrl(sourceUrl, {
        titleHint,
        companyHint,
        locationHint,
      });
      titleHint = fetched.titleHint;
      companyHint = fetched.companyHint;
      locationHint = fetched.locationHint;
      fetchWarning = fetched.fetchWarning;
      if (fetched.rawDescription) {
        rawDescription = fetched.rawDescription;
      }
    }
  }

  if (!rawDescription && !titleHint && !fetchWarning) {
    throw new Error('Provide either a job description, a job title, or a valid public job URL.');
  }

  if (rawDescription) {
    const lines = rawDescription.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!titleHint) {
      const firstLine = lines[0] ?? 'Target Role';
      titleHint = firstLine.length <= 90 ? firstLine : 'Target Role';
    }
    if (!companyHint) {
      const companyMatch = rawDescription.match(/\b(?:at|@|join)\s+([A-Z][A-Za-z0-9&.,\s-]{2,40})/);
      companyHint = companyMatch?.[1]?.split(/[,\n.|]/)[0]?.trim() || 'Target Company';
    }
    if (!locationHint) {
      const locMatch = rawDescription.match(
        /\b(?:Location|Based in|Office)[:\s]+([A-Za-z0-9\s,/-]{3,50})/i,
      );
      locationHint = locMatch?.[1]?.trim() || '';
    }
  } else {
    if (!titleHint) titleHint = 'Target Role';
    if (!companyHint) companyHint = 'Target Company';
  }

  const effectiveText = rawDescription || `${titleHint} at ${companyHint}`;

  return buildVacancyResult({
    effectiveText,
    titleHint,
    companyHint,
    locationHint,
    sourceUrl,
    fetchWarning,
    profile: input.profile,
  });
}
