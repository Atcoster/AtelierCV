import { z } from 'zod';
import { AppLocaleSchema, type AppLocale } from '@/lib/i18n/locales';
import type { ExtractedVacancy } from '@/types';
import {
  extractVacancyFromHtml,
  extractVacancyHintsFromUrl,
  isLikelyBlockedHtml,
} from '@/lib/db/repositories/applications';
import {
  fetchExternalSafe,
  sanitizePlainText,
  sanitizeSafeUrl,
  SsrfBlockedError,
} from '@/lib/security';
import {
  enforceRateLimit,
  getClientIp,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';
import { refineWithAiIfAvailable } from './ai-refine';

const ExtractUrlBodySchema = z.object({
  url: z.string().trim().min(1, 'Vacancy URL is required.').max(2048),
  locale: AppLocaleSchema.optional(),
});

function isHardSsrfRejection(err: SsrfBlockedError): boolean {
  const msg = err.message.toLowerCase();
  return (
    msg.includes('blocked private') ||
    msg.includes('blocked internal') ||
    msg.includes('resolves to a private') ||
    msg.includes('only http and https') ||
    msg.includes('embedded credentials') ||
    msg.includes('invalid url')
  );
}

function partialFallbackResponse(extracted: ExtractedVacancy): Response {
  return jsonOk({
    ok: true,
    partial: true,
    extracted,
    warningCode: 'blocked_or_partial' as const,
  });
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const rateLimited = enforceRateLimit(
      `applications:extract-url:${user.id}:${getClientIp(req)}`,
      { windowMs: 60_000, maxRequests: 20 },
    );
    if (rateLimited) return rateLimited;

    const body = await parseJsonBody(req, ExtractUrlBodySchema);
    if (!body.ok) return body.response;

    const safeUrl = sanitizeSafeUrl(body.data.url, ['https:', 'http:']);
    if (!safeUrl) {
      return jsonError(
        'Please provide a valid public http or https vacancy URL.',
        'INVALID_URL',
        400,
      );
    }

    const locale: AppLocale = body.data.locale ?? 'en';

    try {
      const response = await fetchExternalSafe(safeUrl, {
        timeoutMs: 7000,
        maxBytes: 1_500_000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': `${locale},en;q=0.8`,
        },
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const isTextLike =
        !contentType ||
        contentType.includes('text/html') ||
        contentType.includes('application/xhtml+xml') ||
        contentType.includes('text/plain');

      if (!response.ok || !response.text.trim() || !isTextLike) {
        return partialFallbackResponse(extractVacancyHintsFromUrl(safeUrl));
      }

      const finalUrl = response.url || safeUrl;
      const deterministic = extractVacancyFromHtml(response.text, finalUrl);

      if (isLikelyBlockedHtml(response.text, deterministic)) {
        const hints = extractVacancyHintsFromUrl(safeUrl);
        return partialFallbackResponse({
          companyName: hints.companyName || deterministic.companyName,
          roleTitle: hints.roleTitle || deterministic.roleTitle,
          location: hints.location || deterministic.location,
          salaryRange: deterministic.salaryRange,
          jobUrl: safeUrl,
          notes: '',
          summary: '',
        });
      }

      const bodySnippet = sanitizePlainText(response.text, 6000);
      const extracted = await refineWithAiIfAvailable({
        userId: user.id,
        locale,
        htmlTextSnippet: bodySnippet,
        deterministic,
      });

      return jsonOk({
        ok: true,
        partial: false,
        extracted,
      });
    } catch (err) {
      if (err instanceof SsrfBlockedError && isHardSsrfRejection(err)) {
        return jsonError(err.message, 'SSRF_BLOCKED', 400);
      }

      return partialFallbackResponse(extractVacancyHintsFromUrl(safeUrl));
    }
  });
}
