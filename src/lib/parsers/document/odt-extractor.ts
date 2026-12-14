import JSZip from 'jszip';
import { readZipEntryWithLimit } from '../zip-stream-guard';
import { decodeXmlEntities, normalizeExtractedText } from './text-utils';

const MAX_ODT_ZIP_ENTRIES = 100;
const MAX_ODT_UNCOMPRESSED_BYTES = 20 * 1024 * 1024;

export async function extractTextFromOdt(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const entries = Object.values(zip.files);
  if (entries.length > MAX_ODT_ZIP_ENTRIES) {
    throw new Error(`ODT archive exceeds the maximum of ${MAX_ODT_ZIP_ENTRIES} entries.`);
  }
  const contentFile = zip.file('content.xml');
  if (!contentFile) {
    throw new Error('Invalid ODT archive: missing content.xml.');
  }

  const contentBytes = await readZipEntryWithLimit(
    contentFile,
    MAX_ODT_UNCOMPRESSED_BYTES,
    'ODT content.xml exceeds the 20 MB uncompressed size limit.',
  );
  const xml = contentBytes.toString('utf8');
  const structured = xml
    .replace(/<text:line-break\s*\/?>/gi, '\n')
    .replace(/<text:tab\s*\/?>/gi, '  ')
    .replace(/<text:s(?:\s+text:c="(\d+)")?\s*\/?>/gi, (_m, count?: string) => {
      const n = Math.min(20, Math.max(1, Number(count ?? '1')));
      return ' '.repeat(n);
    })
    .replace(/<\/(text:p|text:h|table:table-row|text:list-item)>/gi, '\n')
    .replace(/<\/(table:table-cell)>/gi, '  ')
    .replace(/<[^>]+>/g, '');

  return normalizeExtractedText(decodeXmlEntities(structured));
}
