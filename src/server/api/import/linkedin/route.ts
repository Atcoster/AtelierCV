import {
  MAX_UPLOAD_BYTES,
  MAX_ZIP_UPLOAD_BYTES,
  SsrfBlockedError,
  logger,
  sanitizeFileName,
  validateUpload,
} from '@/lib/security';
import {
  enhanceImportedProfileWithAi,
  importLinkedInUrl,
  parseLinkedInPdf,
  parseLinkedInText,
  parseLinkedInZip,
  type LinkedInImportResult,
} from '@/lib/parsers';
import {
  applyClipMetadataToProfile,
  LinkedInJsonRequestSchema,
} from '@/lib/parsers/linkedin/clipper-metadata';
import { enforceRateLimit, jsonError, jsonOk, withAuth } from '@/server/route-helpers';

const SINGLE_LINKEDIN_URL_REGEX =
  /^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[^\s]+$/i;

async function finalizeLinkedInResult(userId: string, result: LinkedInImportResult) {
  const { rawText, ...publicResult } = result;
  if (
    result.status !== 'ok' ||
    !result.profile ||
    result.strategy === 'linkedin_zip' ||
    !rawText
  ) {
    return {
      ...publicResult,
      extractionMode: 'smart-local' as const,
    };
  }

  const enhanced = await enhanceImportedProfileWithAi({
    userId,
    rawText,
    baseProfile: result.profile,
  });

  return {
    ...publicResult,
    profile: enhanced.profile,
    diagnostics: enhanced.diagnostics,
    warnings: [...publicResult.warnings, ...enhanced.warnings],
    extractionMode: enhanced.extractionMode,
  };
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`import:linkedin:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 15,
    });
    if (limited) return limited;

    const contentType = req.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
      let formData: FormData;
      try {
        formData = await req.formData();
      } catch {
        return jsonError('Invalid multipart upload.', 'INVALID_FORM_DATA', 400);
      }
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return jsonError('Please attach a LinkedIn PDF export or LinkedIn ZIP archive.', 'MISSING_FILE', 400);
      }
      if (file.size === 0) return jsonError('Uploaded file is empty.', 'EMPTY_FILE', 400);

      const safeName = sanitizeFileName(file.name || 'linkedin-export.pdf');
      const isZipFile =
        safeName.toLowerCase().endsWith('.zip') ||
        file.type === 'application/zip' ||
        file.type === 'application/x-zip-compressed';
      const maxBytes = isZipFile ? MAX_ZIP_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
      if (file.size > maxBytes) {
        const limitMsg = isZipFile ? 'File exceeds the 25 MB upload limit.' : 'File exceeds the 10 MB upload limit.';
        return jsonError(limitMsg, 'FILE_TOO_LARGE', 413);
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const check = validateUpload({
        fileName: safeName,
        mimeType: file.type || '',
        buffer,
        allowedKinds: ['cv-pdf', 'linkedin-zip'],
        maxBytes,
      });
      if (!check.valid) return jsonError(check.error ?? 'Unsupported LinkedIn export file.', 'INVALID_UPLOAD', 400);

      try {
        const result =
          check.kind === 'linkedin-zip'
            ? await parseLinkedInZip(buffer, safeName)
            : await parseLinkedInPdf(buffer, safeName);
        return jsonOk(await finalizeLinkedInResult(user.id, result));
      } catch (err) {
        logger.warn('LinkedIn file import failed', {
          userId: user.id,
          fileName: safeName,
          reason: err instanceof Error ? err.message : 'Unknown error',
        });
        return jsonError('Could not parse the uploaded LinkedIn archive or PDF. Please verify the file and try again.', 'LINKEDIN_PARSE_FAILED', 422);
      }
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return jsonError('Invalid JSON payload.', 'INVALID_JSON', 400);
    }

    const parsed = LinkedInJsonRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonError(
        'Invalid LinkedIn import payload.',
        'VALIDATION_ERROR',
        400,
        parsed.error.flatten(),
      );
    }

    const { mode } = parsed.data;
    let url = parsed.data.url?.trim() ?? '';
    let text = parsed.data.text?.trim() ?? '';

    // Smart auto-detection if user pasted a LinkedIn URL into text or full text into URL
    if (text && SINGLE_LINKEDIN_URL_REGEX.test(text) && !url) {
      url = text;
      text = '';
    } else if (
      url &&
      (url.includes('\n') || (!/^https?:\/\//i.test(url) && !/linkedin\.com/i.test(url) && url.length >= 30))
    ) {
      text = url;
      url = '';
    }

    if (mode === 'text' || (!url && text)) {
      if (!text || text.length < 20) {
        return jsonError(
          'Please paste at least 20 characters of LinkedIn profile text.',
          'VALIDATION_ERROR',
          400,
        );
      }
      const textResult = parseLinkedInText(text);
      if (textResult.profile) {
        applyClipMetadataToProfile(textResult.profile, parsed.data);
      }
      return jsonOk(await finalizeLinkedInResult(user.id, textResult));
    }

    if (!url) {
      return jsonError(
        'Provide a LinkedIn profile URL, pasted text, or PDF/ZIP export.',
        'VALIDATION_ERROR',
        400,
      );
    }

    try {
      const result = await importLinkedInUrl(url);
      return jsonOk(await finalizeLinkedInResult(user.id, result));
    } catch (err) {
      if (err instanceof SsrfBlockedError) {
        return jsonError(err.message, 'SSRF_BLOCKED', 400);
      }
      logger.warn('LinkedIn URL import failed', {
        userId: user.id,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
      return jsonError(
        'Unable to import from that LinkedIn URL. Please upload your LinkedIn PDF export or paste your profile text.',
        'LINKEDIN_URL_ERROR',
        400,
      );
    }
  });
}
