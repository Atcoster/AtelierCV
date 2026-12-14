import type { CareerProfile, ProfileDiagnostic } from '@/types';

export const ACCEPTED_IMPORT_EXTENSIONS = ['.pdf', '.zip', '.docx', '.odt', '.txt'];
export const ACCEPTED_IMPORT_ATTR =
  '.pdf,.zip,.docx,.odt,.txt,application/pdf,application/zip,application/x-zip-compressed,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text,text/plain';
export const MAX_DOC_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_ZIP_UPLOAD_BYTES = 25 * 1024 * 1024;
export const IMPORT_FORMAT_PILLS = ['PDF', 'ZIP', 'DOCX', 'ODT', 'TXT'] as const;

export interface ImportApiResult {
  profile: CareerProfile;
  diagnostics?: ProfileDiagnostic[];
  rawTextLength?: number;
  isLikelyScanned?: boolean;
  warnings?: string[];
  extractionMode?: 'ai-enhanced' | 'smart-local';
}

export interface ExistingProfileRecord {
  profile: CareerProfile;
  completenessScore: number;
  updatedAt: string;
}

export function validateCvFile(
  file: File,
  messages: { invalid: string; empty: string; tooLarge: string },
): string | null {
  const lower = file.name.toLowerCase();
  const hasValidExt = ACCEPTED_IMPORT_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) return messages.invalid;
  if (file.size === 0) return messages.empty;
  const maxBytes = lower.endsWith('.zip') ? MAX_ZIP_UPLOAD_BYTES : MAX_DOC_UPLOAD_BYTES;
  if (file.size > maxBytes) return messages.tooLarge;
  return null;
}

export async function uploadCvFileApi(
  file: File,
  fallbackError: string,
): Promise<ImportApiResult> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch('/api/import/cv', {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || fallbackError);
  }
  return (await res.json()) as ImportApiResult;
}

export async function pasteCvTextApi(
  text: string,
  fallbackError: string,
): Promise<ImportApiResult> {
  const res = await fetch('/api/import/cv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || fallbackError);
  }
  return (await res.json()) as ImportApiResult;
}

export async function fetchExistingProfileApi(
  fallbackError: string,
): Promise<ExistingProfileRecord> {
  const res = await fetch('/api/profile');
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || fallbackError);
  }
  const data = (await res.json()) as {
    profile: CareerProfile;
    completenessScore?: number;
    updatedAt?: string;
  };
  return {
    profile: data.profile,
    completenessScore: data.completenessScore ?? 0,
    updatedAt: data.updatedAt ?? '',
  };
}
