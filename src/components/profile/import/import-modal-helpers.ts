import type { CareerProfile, ProfileDiagnostic } from '@/types';
import type { LinkedInClipPayload } from '@/lib/parsers/linkedin/clipper-protocol';

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export interface ImportPreviewState {
  profile: CareerProfile;
  diagnostics: ProfileDiagnostic[];
  warnings: string[];
  isLikelyScanned?: boolean;
  extractionMode?: 'ai-enhanced' | 'smart-local';
}

interface CvImportApiResponse {
  profile?: CareerProfile;
  diagnostics?: ProfileDiagnostic[];
  warnings?: string[];
  isLikelyScanned?: boolean;
  extractionMode?: 'ai-enhanced' | 'smart-local';
  error?: string;
}

export const ACCEPTED_IMPORT_EXT = ['.pdf', '.zip', '.docx', '.odt', '.txt'];
export const ACCEPTED_IMPORT_ATTR =
  '.pdf,.zip,.docx,.odt,.txt,application/pdf,application/zip,application/x-zip-compressed,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text,text/plain';
export const MAX_DOC_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_ZIP_UPLOAD_BYTES = 25 * 1024 * 1024;
export const IMPORT_FORMAT_PILLS = ['PDF', 'ZIP', 'DOCX', 'ODT', 'TXT'] as const;

export function validateImportFile(file: File, t: TranslateFn): string | null {
  const lower = file.name.toLowerCase();
  if (!ACCEPTED_IMPORT_EXT.some((ext) => lower.endsWith(ext))) {
    return t('profile.importInvalidCvFile');
  }
  if (file.size === 0) {
    return t('create.fileEmptyError');
  }
  const maxBytes = lower.endsWith('.zip') ? MAX_ZIP_UPLOAD_BYTES : MAX_DOC_UPLOAD_BYTES;
  if (file.size > maxBytes) {
    return t('create.fileTooLargeError');
  }
  return null;
}

async function parseCvImportResponse(
  res: Response,
  fallbackError: string,
  missingProfileError: string,
): Promise<ImportPreviewState> {
  const data = (await res.json().catch(() => ({}))) as CvImportApiResponse;
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  if (!data.profile) {
    throw new Error(missingProfileError);
  }
  return {
    profile: data.profile,
    diagnostics: data.diagnostics ?? [],
    warnings: data.warnings ?? [],
    isLikelyScanned: data.isLikelyScanned,
    extractionMode: data.extractionMode,
  };
}

export async function requestCvImportFromText(
  text: string,
  t: TranslateFn,
): Promise<ImportPreviewState> {
  const res = await fetch('/api/import/cv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: text.trim() }),
  });
  return parseCvImportResponse(
    res,
    t('profile.importParsePastedError'),
    t('profile.importParsePastedError'),
  );
}

export async function requestCvImportFromFile(
  file: File,
  t: TranslateFn,
): Promise<ImportPreviewState> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/import/cv', {
    method: 'POST',
    body: formData,
  });
  return parseCvImportResponse(
    res,
    t('profile.importParseUploadedError'),
    t('profile.importNoDataError'),
  );
}

export async function requestLinkedInImportFromClip(
  payload: LinkedInClipPayload,
  t: TranslateFn,
  signal?: AbortSignal,
): Promise<ImportPreviewState> {
  const res = await fetch('/api/import/linkedin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'text',
      text: payload.text.trim(),
      sourceUrl: payload.sourceUrl,
      photoDataUrl: payload.photoDataUrl,
      contactHints: payload.contactHints,
      heroHints: payload.heroHints,
    }),
    signal,
  });
  return parseCvImportResponse(
    res,
    t('profile.linkedinClipFailed'),
    t('profile.linkedinClipEmpty'),
  );
}
