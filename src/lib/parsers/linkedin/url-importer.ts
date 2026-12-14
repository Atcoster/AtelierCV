import {
  assertSafeExternalUrl,
  fetchExternalSafe,
  SsrfBlockedError,
  sanitizePlainText,
  stripHtmlTags,
} from '@/lib/security';
import { reconstructProfileFromText } from '../profile-reconstructor';
import { cleanLinkedInArtifacts } from './text-utils';
import type { LinkedInImportResult } from './types';

function publicUrlFallback(reason: string): LinkedInImportResult {
  return {
    status: 'fallback_required',
    strategy: 'public_url',
    reason,
    strategies: ['pdf_export', 'paste_text'],
    profile: null,
    diagnostics: [],
    warnings: [],
  };
}

export async function importLinkedInUrl(rawUrl: string): Promise<LinkedInImportResult> {
  let preParsed: URL;
  try {
    preParsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Please enter a valid LinkedIn profile URL (e.g., https://www.linkedin.com/in/your-handle).');
  }
  const preHost = preParsed.hostname.toLowerCase();
  if (preHost !== 'linkedin.com' && !preHost.endsWith('.linkedin.com')) {
    throw new Error('Please enter a valid LinkedIn profile URL (e.g., https://www.linkedin.com/in/your-handle).');
  }

  const safeUrl = await assertSafeExternalUrl(rawUrl);
  const host = safeUrl.hostname.toLowerCase();
  if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) {
    throw new Error('Please enter a valid LinkedIn profile URL (e.g., https://www.linkedin.com/in/your-handle).');
  }

  try {
    const response = await fetchExternalSafe(safeUrl.toString(), {
      timeoutMs: 9000,
      maxBytes: 2 * 1024 * 1024,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; AtelierCV-ProfileImporter/1.0; +https://github.com/Atcoster/AtelierCV)',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    const finalUrl = response.url || safeUrl.toString();
    if (
      response.status === 403 ||
      response.status === 999 ||
      response.status === 401 ||
      response.status === 429 ||
      /authwall|login|checkpoint|uas\/login/i.test(finalUrl)
    ) {
      return publicUrlFallback(
        `LinkedIn blocked direct automated access (HTTP ${response.status} / authwall). LinkedIn requires sign-in for full profile views. Please export your profile via LinkedIn "More -> Save to PDF" or paste your profile text below.`,
      );
    }

    if (!response.ok) {
      return publicUrlFallback(
        `Could not retrieve the LinkedIn URL (HTTP ${response.status}). Please upload your LinkedIn PDF export or paste your profile text.`,
      );
    }

    const html = response.text;
    if (/authwall|sign in to view|join linkedin/i.test(html.slice(0, 12_000))) {
      return publicUrlFallback(
        'LinkedIn returned a sign-in gate instead of the public profile. Please export your profile using LinkedIn "Save to PDF" or paste your profile text.',
      );
    }

    // Extract title / og:description / JSON-LD Person if genuinely public
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const ogDescMatch = html.match(
      /<meta[^>]+(?:property|name)=["'](?:og:description|description)["'][^>]+content=["']([^"']+)["']/i,
    );
    const bodyText = sanitizePlainText(stripHtmlTags(html), 30_000);
    const combinedText = [
      titleMatch?.[1]?.replace(/\s*\|\s*LinkedIn.*$/i, '').trim() ?? '',
      ogDescMatch?.[1]?.trim() ?? '',
      bodyText,
    ]
      .filter(Boolean)
      .join('\n');

    if (combinedText.length < 80) {
      return publicUrlFallback(
        'The public LinkedIn response did not contain enough readable profile details. Please upload your LinkedIn PDF export or paste your profile text.',
      );
    }

    const cleanedText = cleanLinkedInArtifacts(combinedText);
    const { profile, diagnostics } = reconstructProfileFromText(
      cleanedText,
      { sourceType: 'url', fileName: safeUrl.toString() },
    );
    profile.personalDetails.linkedinUrl = safeUrl.toString();

    return {
      status: 'ok',
      strategy: 'public_url',
      profile,
      diagnostics,
      warnings: [
        'Public LinkedIn URL pages only expose limited summary metadata. Review and supplement any missing experience details before saving.',
      ],
      rawText: cleanedText,
    };
  } catch (err) {
    if (err instanceof SsrfBlockedError) {
      throw err;
    }
    return publicUrlFallback(
      err instanceof Error && err.name === 'AbortError'
        ? 'LinkedIn request timed out. Please upload your LinkedIn PDF export or paste your profile text.'
        : 'Unable to fetch the LinkedIn URL directly. Please upload your LinkedIn PDF export or paste your profile text.',
    );
  }
}
