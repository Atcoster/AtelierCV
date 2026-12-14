import { z } from 'zod';
import { CareerProfileSchema, type CareerProfile } from '@/types';
import {
  MAX_UPLOAD_BYTES, MAX_ZIP_UPLOAD_BYTES, logger, sanitizeFileName, validateUpload,
} from '@/lib/security';
import {
  detectDocumentFormat, enhanceImportedProfileWithAi, normalizeExtractedText,
  parseDocumentBuffer, parseLinkedInText, parseLinkedInZip, reconstructProfileFromText,
} from '@/lib/parsers';
import { enforceRateLimit, jsonError, jsonOk, withAuth } from '@/server/route-helpers';

const LINKEDIN_PASTE_MARKER_REGEX =
  /(?:Open to|Resources|Add profile section|Enhance profile|Analytics\s*\n\s*Private to you|Show credential|Contact info)/i;

const PasteCvSchema = z.object({
  text: z.string().min(20, 'Please paste at least 20 characters of CV text.').max(120_000),
  fileName: z.string().max(120).optional(),
});

async function respondWithEnhancedProfile(params: {
  userId: string; rawText: string; rawTextLength: number; baseProfile: CareerProfile; format: string; priorWarnings?: string[];
}) {
  const enhanced = await enhanceImportedProfileWithAi({
    userId: params.userId, rawText: params.rawText, baseProfile: params.baseProfile,
  });
  return jsonOk({
    profile: enhanced.profile,
    diagnostics: enhanced.diagnostics,
    rawTextLength: params.rawTextLength,
    format: params.format,
    isLikelyScanned: false,
    warnings: [...(params.priorWarnings ?? []), ...enhanced.warnings],
    extractionMode: enhanced.extractionMode,
  });
}

async function handleJsonPaste(req: Request, userId: string) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 'INVALID_JSON', 400);
  }
  const parsed = PasteCvSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonError('Please paste at least 20 characters of CV text.', 'VALIDATION_ERROR', 400, parsed.error.flatten());
  }
  const rawText = normalizeExtractedText(parsed.data.text);
  const safeName = sanitizeFileName(parsed.data.fileName || 'pasted-cv.txt');
  const liResult = LINKEDIN_PASTE_MARKER_REGEX.test(rawText) ? parseLinkedInText(rawText) : null;
  const baseProfile =
    liResult?.profile ??
    reconstructProfileFromText(rawText, { sourceType: 'manual', fileName: safeName }).profile;

  return respondWithEnhancedProfile({
    userId,
    rawText: liResult?.rawText || rawText,
    rawTextLength: rawText.length,
    baseProfile,
    format: 'txt',
  });
}

async function handleZipUpload(userId: string, safeName: string, mimeType: string, buffer: Buffer) {
  const check = validateUpload({
    fileName: safeName,
    mimeType,
    buffer,
    allowedKinds: ['linkedin-zip'],
    maxBytes: MAX_ZIP_UPLOAD_BYTES,
  });
  if (!check.valid) {
    return jsonError(check.error ?? 'Invalid upload signature.', 'INVALID_UPLOAD', 400);
  }
  try {
    const zipResult = await parseLinkedInZip(buffer, safeName);
    if (zipResult.profile && zipResult.rawText) {
      return respondWithEnhancedProfile({
        userId,
        rawText: zipResult.rawText,
        rawTextLength: zipResult.rawText.length,
        baseProfile: zipResult.profile,
        format: 'zip',
        priorWarnings: zipResult.warnings,
      });
    }
    return jsonOk({
      profile: zipResult.profile,
      diagnostics: zipResult.diagnostics,
      rawTextLength: zipResult.rawText?.length ?? 0,
      format: 'zip',
      isLikelyScanned: false,
      warnings: zipResult.warnings,
      extractionMode: 'smart-local',
    });
  } catch (err) {
    logger.warn('LinkedIn ZIP import failed', {
      userId,
      fileName: safeName,
      reason: err instanceof Error ? err.message : 'Unknown error',
    });
    return jsonError(
      err instanceof Error ? err.message : 'Could not extract profile data from the uploaded ZIP archive.',
      'PARSE_FAILED',
      422,
    );
  }
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`import:cv:${user.id}`, { windowMs: 60_000, maxRequests: 15 });
    if (limited) return limited;

    const contentType = req.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      return handleJsonPaste(req, user.id);
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return jsonError('Expected multipart form data with a "file" field.', 'INVALID_FORM_DATA', 400);
    }

    const file = formData.get('file');
    if (!(file instanceof File)) return jsonError('No file provided in "file" field.', 'MISSING_FILE', 400);
    if (file.size === 0) return jsonError('Uploaded file is empty.', 'EMPTY_FILE', 400);

    const safeName = sanitizeFileName(file.name || 'resume');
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
    if (isZipFile) {
      return handleZipUpload(user.id, safeName, file.type || '', buffer);
    }

    const detectedFormat = detectDocumentFormat(safeName, file.type || '', buffer);
    if (!detectedFormat) {
      return jsonError('Unsupported document format. Accepted formats: PDF, ZIP, DOCX, ODT, TXT.', 'UNSUPPORTED_FILE', 400);
    }
    if (detectedFormat === 'pdf' || detectedFormat === 'docx') {
      const check = validateUpload({ fileName: safeName, mimeType: file.type || '', buffer, allowedKinds: ['cv-pdf', 'cv-docx'] });
      if (!check.valid) return jsonError(check.error ?? 'Invalid upload signature.', 'INVALID_UPLOAD', 400);
    }

    try {
      const parsedDoc = await parseDocumentBuffer({ buffer, fileName: safeName, mimeType: file.type || '' });
      if (parsedDoc.isLikelyScanned) {
        return jsonOk({
          profile: CareerProfileSchema.parse({}),
          diagnostics: [],
          rawTextLength: parsedDoc.rawTextLength,
          format: parsedDoc.format,
          isLikelyScanned: true,
          warnings: parsedDoc.warnings,
          extractionMode: 'smart-local',
        });
      }
      const sourceType = parsedDoc.format === 'pdf' ? 'pdf' : parsedDoc.format === 'docx' ? 'docx' : 'manual';
      const { profile } = reconstructProfileFromText(parsedDoc.rawText, { sourceType, fileName: safeName });
      return respondWithEnhancedProfile({
        userId: user.id,
        rawText: parsedDoc.rawText,
        rawTextLength: parsedDoc.rawTextLength,
        baseProfile: profile,
        format: parsedDoc.format,
        priorWarnings: parsedDoc.warnings,
      });
    } catch (err) {
      logger.warn('CV document import failed', {
        userId: user.id, fileName: safeName, format: detectedFormat,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
      return jsonError('Could not extract readable content from the uploaded document. Please re-export as PDF, DOCX, ODT, or UTF-8 TXT.', 'PARSE_FAILED', 422);
    }
  });
}
