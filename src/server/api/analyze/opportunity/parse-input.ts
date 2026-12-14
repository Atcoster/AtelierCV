import { z } from 'zod';
import { MAX_UPLOAD_BYTES, logger, sanitizeFileName, validateUpload } from '@/lib/security';
import { detectDocumentFormat, parseDocumentBuffer } from '@/lib/parsers';
import { jsonError, parseJsonBody } from '@/server/route-helpers';

export const OpportunitySchema = z.object({
  jobUrl: z.string().max(2000).optional(),
  jobDescription: z.string().max(40_000).optional(),
  companyUrl: z.string().max(2000).optional(),
  jobTitle: z.string().max(160).optional(),
  companyName: z.string().max(160).optional(),
});

export type ParsedOpportunityInput = z.infer<typeof OpportunitySchema> & {
  uploadedFileName: string | null;
};

type ParseResult = { ok: true; data: ParsedOpportunityInput } | { ok: false; response: Response };

const fail = (error: string, code: string, status: number, details?: unknown): ParseResult => ({
  ok: false,
  response: jsonError(error, code, status, details),
});

function readFormField(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

export async function parseOpportunityRequest(req: Request, userId: string): Promise<ParseResult> {
  const contentType = req.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    const body = await parseJsonBody(req, OpportunitySchema);
    return body.ok ? { ok: true, data: { ...body.data, uploadedFileName: null } } : body;
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch (err) {
    logger.warn('Failed to parse opportunity multipart form data', {
      userId,
      reason: err instanceof Error ? err.message : 'Unknown error',
    });
    return fail('Invalid multipart form data.', 'INVALID_FORM_DATA', 400);
  }

  const parsedFields = OpportunitySchema.safeParse({
    jobUrl: readFormField(formData, 'jobUrl'),
    jobDescription: readFormField(formData, 'jobDescription'),
    companyUrl: readFormField(formData, 'companyUrl'),
    jobTitle: readFormField(formData, 'jobTitle'),
    companyName: readFormField(formData, 'companyName'),
  });
  if (!parsedFields.success) {
    return fail('Validation failed.', 'VALIDATION_ERROR', 400, parsedFields.error.flatten());
  }

  const fields = parsedFields.data;
  const file = formData.get('file');
  if (!(file instanceof File)) return { ok: true, data: { ...fields, uploadedFileName: null } };
  if (file.size === 0) return fail('Uploaded file is empty.', 'EMPTY_FILE', 400);
  if (file.size > MAX_UPLOAD_BYTES) return fail('File exceeds the 10 MB upload limit.', 'FILE_TOO_LARGE', 413);

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0) return fail('Uploaded file is empty.', 'EMPTY_FILE', 400);
  if (buffer.length > MAX_UPLOAD_BYTES) return fail('File exceeds the 10 MB upload limit.', 'FILE_TOO_LARGE', 413);

  const safeName = sanitizeFileName(file.name || 'vacancy');
  const dotIdx = safeName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? safeName.slice(dotIdx).toLowerCase() : '';
  const detectedFormat = detectDocumentFormat(safeName, file.type || '', buffer);
  if (!detectedFormat || detectedFormat === 'odt' || (detectedFormat === 'txt' && ext !== '' && ext !== '.txt')) {
    return fail('Unsupported document format. Accepted formats: PDF, DOCX, TXT.', 'UNSUPPORTED_FILE', 400);
  }

  if (detectedFormat === 'pdf' || detectedFormat === 'docx') {
    const check = validateUpload({
      fileName: safeName,
      mimeType: file.type || '',
      buffer,
      allowedKinds: ['cv-pdf', 'cv-docx'],
    });
    if (!check.valid) return fail(check.error ?? 'Invalid upload signature.', 'INVALID_UPLOAD', 400);
  }

  try {
    const parsedDoc = await parseDocumentBuffer({ buffer, fileName: safeName, mimeType: file.type || '' });
    const extractedText = parsedDoc.rawText.trim();
    if (extractedText.length < 15 && !fields.jobUrl?.trim() && !fields.jobDescription?.trim() && !fields.jobTitle?.trim()) {
      return fail(
        'Could not extract enough readable text from the uploaded vacancy file. Upload a text-selectable PDF, DOCX, or TXT file, or paste the job description.',
        'INSUFFICIENT_FILE_TEXT',
        422,
      );
    }
    const combinedDescription =
      [fields.jobDescription?.trim(), extractedText].filter(Boolean).join('\n\n') || undefined;
    return { ok: true, data: { ...fields, jobDescription: combinedDescription, uploadedFileName: safeName } };
  } catch (err) {
    logger.warn('Vacancy file parsing failed', {
      userId,
      fileName: safeName,
      format: detectedFormat,
      reason: err instanceof Error ? err.message : 'Unknown error',
    });
    return fail('Could not extract readable text from the uploaded vacancy file.', 'PARSE_FAILED', 422);
  }
}
