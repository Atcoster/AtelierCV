import { parseDocumentBuffer, normalizeExtractedText } from './document-parser';
import { cleanLinkedInArtifacts } from './linkedin/text-utils';
import type { LinkedInImportResult } from './linkedin/types';
import { importLinkedInUrl } from './linkedin/url-importer';
import { parseLinkedInZip } from './linkedin/zip-parser';
import { reconstructProfileFromText } from './profile-reconstructor';

export type { LinkedInImportResult };
export { importLinkedInUrl, parseLinkedInZip };

export async function parseLinkedInPdf(
  buffer: Buffer,
  fileName = 'linkedin-profile.pdf',
): Promise<LinkedInImportResult> {
  const doc = await parseDocumentBuffer({
    buffer,
    fileName,
    mimeType: 'application/pdf',
  });

  if (doc.isLikelyScanned) {
    return {
      status: 'fallback_required',
      strategy: 'pdf_export',
      reason:
        'This PDF appears to be scanned or image-only. Please use LinkedIn "Save to PDF" (text-selectable) or paste your LinkedIn profile text.',
      strategies: ['pdf_export', 'paste_text'],
      profile: null,
      diagnostics: [],
      warnings: doc.warnings,
    };
  }

  const cleaned = cleanLinkedInArtifacts(doc.rawText);
  const { profile, diagnostics } = reconstructProfileFromText(cleaned, {
    sourceType: 'pdf',
    fileName,
  });

  return {
    status: 'ok',
    strategy: 'pdf_export',
    profile,
    diagnostics,
    warnings: doc.warnings,
    rawText: cleaned,
  };
}

export function parseLinkedInText(rawText: string): LinkedInImportResult {
  const normalized = cleanLinkedInArtifacts(normalizeExtractedText(rawText));
  const { profile, diagnostics } = reconstructProfileFromText(normalized, {
    sourceType: 'manual',
    fileName: 'linkedin-pasted-text.txt',
  });

  return {
    status: 'ok',
    strategy: 'paste_text',
    profile,
    diagnostics,
    warnings: [],
    rawText: normalized,
  };
}
