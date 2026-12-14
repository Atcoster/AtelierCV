import type { SupportedDocumentFormat } from './types';

export function detectDocumentFormat(
  fileName: string,
  mimeType: string,
  buffer: Buffer,
): SupportedDocumentFormat | null {
  const lowerName = fileName.toLowerCase();
  const lowerMime = mimeType.toLowerCase();

  if (
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString('ascii') === '%PDF-'
  ) {
    return 'pdf';
  }

  const isZip =
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05);

  if (isZip) {
    if (
      lowerName.endsWith('.odt') ||
      lowerMime === 'application/vnd.oasis.opendocument.text'
    ) {
      return 'odt';
    }
    if (
      lowerName.endsWith('.docx') ||
      lowerMime ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      return 'docx';
    }
    // Peek inside zip to disambiguate ODT vs DOCX if extension was stripped
    const asciiPreview = buffer.subarray(0, Math.min(buffer.length, 4096)).toString('latin1');
    if (asciiPreview.includes('opendocument.text') || asciiPreview.includes('content.xml')) {
      return 'odt';
    }
    if (asciiPreview.includes('word/document.xml')) {
      return 'docx';
    }
  }

  if (
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md') ||
    lowerMime.startsWith('text/plain')
  ) {
    return 'txt';
  }

  return null;
}
