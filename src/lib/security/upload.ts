import crypto from 'node:crypto';
import type { UploadedAssetKind } from '@/types';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_ZIP_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export interface UploadValidationInput {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  allowedKinds?: UploadedAssetKind[];
  maxBytes?: number;
}

export interface UploadValidationResult {
  valid: boolean;
  kind: UploadedAssetKind;
  sanitizedFileName: string;
  detectedMimeType: string;
  sha256: string;
  sizeBytes: number;
  error?: string;
}

export function sanitizeFileName(rawName: string): string {
  const base = (rawName.split(/[/\\]/).pop() ?? '').trim();
  let cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_{2,}/g, '_');
  if (cleaned.length > 120) {
    const dotIdx = cleaned.lastIndexOf('.');
    const ext = dotIdx > 0 ? cleaned.slice(dotIdx) : '';
    if (ext && ext.length <= 12) {
      cleaned = `${cleaned.slice(0, Math.max(1, 120 - ext.length))}${ext}`;
    } else {
      cleaned = cleaned.slice(0, 120);
    }
  }
  if (!cleaned || cleaned === '.' || cleaned === '..' || /^\.+$/.test(cleaned)) {
    return 'upload';
  }
  return cleaned;
}

function hasPrefix(buf: Buffer, bytes: number[]): boolean {
  if (buf.length < bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buf[i] !== bytes[i]) return false;
  }
  return true;
}

function detectSignature(
  buf: Buffer,
  ext: string,
  declaredMime: string,
): { kind: UploadedAssetKind; mime: string } | null {
  // PDF: %PDF-
  if (hasPrefix(buf, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return { kind: 'cv-pdf', mime: 'application/pdf' };
  }

  // PNG
  if (hasPrefix(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { kind: 'profile-photo', mime: 'image/png' };
  }

  // JPEG
  if (hasPrefix(buf, [0xff, 0xd8, 0xff])) {
    return { kind: 'profile-photo', mime: 'image/jpeg' };
  }

  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { kind: 'profile-photo', mime: 'image/webp' };
  }

  // ZIP-based formats: DOCX vs LinkedIn ZIP
  if (
    hasPrefix(buf, [0x50, 0x4b, 0x03, 0x04]) ||
    hasPrefix(buf, [0x50, 0x4b, 0x05, 0x06]) ||
    hasPrefix(buf, [0x50, 0x4b, 0x07, 0x08])
  ) {
    if (
      ext === '.docx' ||
      declaredMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      return {
        kind: 'cv-docx',
        mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      };
    }
    if (ext === '.zip' || declaredMime === 'application/zip' || declaredMime === 'application/x-zip-compressed') {
      return { kind: 'linkedin-zip', mime: 'application/zip' };
    }
  }

  return null;
}

export function validateUpload(input: UploadValidationInput): UploadValidationResult {
  const sanitizedFileName = sanitizeFileName(input.fileName);
  const sizeBytes = input.buffer.length;
  const sha256 = crypto.createHash('sha256').update(input.buffer).digest('hex');

  if (sizeBytes === 0) {
    return {
      valid: false,
      kind: 'other',
      sanitizedFileName,
      detectedMimeType: input.mimeType || 'application/octet-stream',
      sha256,
      sizeBytes,
      error: 'Uploaded file is empty.',
    };
  }

  const effectiveMaxBytes = input.maxBytes ?? MAX_UPLOAD_BYTES;
  if (sizeBytes > effectiveMaxBytes) {
    const limitMb = Math.round(effectiveMaxBytes / (1024 * 1024));
    return {
      valid: false,
      kind: 'other',
      sanitizedFileName,
      detectedMimeType: input.mimeType || 'application/octet-stream',
      sha256,
      sizeBytes,
      error: `File exceeds the ${limitMb} MB upload limit (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB).`,
    };
  }

  const dotIdx = sanitizedFileName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? sanitizedFileName.slice(dotIdx).toLowerCase() : '';
  const detected = detectSignature(input.buffer, ext, input.mimeType.toLowerCase());

  if (!detected) {
    return {
      valid: false,
      kind: 'other',
      sanitizedFileName,
      detectedMimeType: input.mimeType || 'application/octet-stream',
      sha256,
      sizeBytes,
      error: 'Unsupported or mismatched file signature. Accepted formats: PDF, DOCX, ZIP, PNG, JPEG, WEBP.',
    };
  }

  if (input.allowedKinds && !input.allowedKinds.includes(detected.kind)) {
    return {
      valid: false,
      kind: detected.kind,
      sanitizedFileName,
      detectedMimeType: detected.mime,
      sha256,
      sizeBytes,
      error: `File type "${detected.kind}" is not permitted for this upload slot.`,
    };
  }

  return {
    valid: true,
    kind: detected.kind,
    sanitizedFileName,
    detectedMimeType: detected.mime,
    sha256,
    sizeBytes,
  };
}
