import type JSZip from 'jszip';
import { MAX_UPLOAD_BYTES } from '@/lib/security';
import { parseDocumentBuffer } from '../document-parser';
import { readZipEntryWithLimit } from '../zip-stream-guard';
import { normalizeLoadedProfile } from '../profile-normalizer';
import {
  detectProfileDiagnostics,
  reconstructProfileFromText,
} from '../profile-reconstructor';
import type { LinkedInImportResult } from './types';

export const MAX_ZIP_ENTRIES = 600;
export const MAX_ZIP_UNCOMPRESSED_BYTES = 20 * 1024 * 1024;
const ZIP_FALLBACK_DOC_EXTENSIONS = ['.pdf', '.docx', '.odt', '.txt'] as const;

export function isSafeZipEntry(entry: JSZip.JSZipObject): boolean {
  if (entry.dir) return false;
  const name = entry.name;
  if (!name || name.includes('..') || name.startsWith('/') || name.startsWith('\\')) {
    return false;
  }
  if (/(?:^|[/\\])__MACOSX(?:[/\\]|$)/i.test(name)) {
    return false;
  }
  return true;
}

function getZipEntryBaseName(entryName: string): string {
  const lastSlash = Math.max(entryName.lastIndexOf('/'), entryName.lastIndexOf('\\'));
  return (lastSlash >= 0 ? entryName.slice(lastSlash + 1) : entryName).trim();
}

export function normalizeCsvBaseName(entryName: string): string {
  return getZipEntryBaseName(entryName).toLowerCase().replace(/[\s_-]+/g, '');
}

export async function tryExtractCvDocumentFromZip(
  entries: JSZip.JSZipObject[],
  initialUncompressedBytes: number,
): Promise<LinkedInImportResult | null> {
  const candidates = entries
    .filter((entry) => {
      if (!isSafeZipEntry(entry)) return false;
      const base = getZipEntryBaseName(entry.name);
      if (!base || base.startsWith('._')) return false;
      const lower = base.toLowerCase();
      return ZIP_FALLBACK_DOC_EXTENSIONS.some((ext) => lower.endsWith(ext));
    })
    .sort((a, b) => {
      const extRank = (name: string) => {
        const lower = name.toLowerCase();
        return ZIP_FALLBACK_DOC_EXTENSIONS.findIndex((ext) => lower.endsWith(ext));
      };
      return extRank(a.name) - extRank(b.name);
    });

  let totalBytes = initialUncompressedBytes;
  for (const entry of candidates) {
    const remaining = Math.max(0, MAX_ZIP_UNCOMPRESSED_BYTES - totalBytes);
    const entryCap = Math.min(MAX_UPLOAD_BYTES, remaining);
    const limitMessage =
      remaining < MAX_UPLOAD_BYTES
        ? 'LinkedIn ZIP archive uncompressed content exceeds the 20 MB safety limit.'
        : 'The CV document inside this ZIP archive exceeds the 10 MB upload limit.';
    const rawBytes = await readZipEntryWithLimit(entry, entryCap, limitMessage);
    totalBytes += rawBytes.byteLength;

    const docFileName = getZipEntryBaseName(entry.name) || 'resume';
    try {
      const parsedDoc = await parseDocumentBuffer({
        buffer: rawBytes,
        fileName: docFileName,
      });
      if (parsedDoc.isLikelyScanned || parsedDoc.rawText.trim().length < 20) {
        continue;
      }
      const sourceType =
        parsedDoc.format === 'pdf' ? 'pdf' : parsedDoc.format === 'docx' ? 'docx' : 'manual';
      const { profile: rawProfile } = reconstructProfileFromText(parsedDoc.rawText, {
        sourceType,
        fileName: docFileName,
      });
      const normalizedProfile = normalizeLoadedProfile(rawProfile).profile;
      const diagnostics = detectProfileDiagnostics(normalizedProfile);
      normalizedProfile.diagnostics = diagnostics;

      return {
        status: 'ok',
        strategy: 'linkedin_zip',
        profile: normalizedProfile,
        diagnostics,
        warnings: [
          ...parsedDoc.warnings,
          `No LinkedIn CSV export files were found in this ZIP; extracted profile from "${docFileName}" inside the archive.`,
        ],
        rawText: parsedDoc.rawText,
      };
    } catch (err) {
      if (err instanceof Error && err.message.includes('exceeds')) {
        throw err;
      }
      continue;
    }
  }

  return null;
}
