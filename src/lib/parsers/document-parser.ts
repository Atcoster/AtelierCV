import mammoth from 'mammoth';
import { detectDocumentFormat } from './document/format-detector';
import { extractTextFromOdt } from './document/odt-extractor';
import { parsePdfDocument } from './document/pdf-parser';
import { normalizeExtractedText } from './document/text-utils';
import type { DocumentParseResult, SupportedDocumentFormat } from './document/types';
import { assertSafeZipArchiveSize } from './zip-stream-guard';

export type { DocumentParseResult, SupportedDocumentFormat };
export { detectDocumentFormat, extractTextFromOdt, normalizeExtractedText };

export async function parseDocumentBuffer(input: {
  buffer: Buffer;
  fileName: string;
  mimeType?: string;
}): Promise<DocumentParseResult> {
  const { buffer, fileName, mimeType = '' } = input;
  const warnings: string[] = [];

  if (!buffer || buffer.length === 0) {
    throw new Error('The uploaded file is empty.');
  }

  const format = detectDocumentFormat(fileName, mimeType, buffer);
  if (!format) {
    throw new Error(
      'Unsupported document format. Please upload a PDF, DOCX, ODT, or TXT file.',
    );
  }

  if (format === 'pdf') {
    return parsePdfDocument(buffer, fileName);
  }

  if (format === 'docx') {
    await assertSafeZipArchiveSize(buffer);
    const result = await mammoth.extractRawText({ buffer });
    const rawText = normalizeExtractedText(result.value ?? '');
    for (const msg of result.messages ?? []) {
      if (msg.type === 'warning' || msg.type === 'error') {
        warnings.push(msg.message);
      }
    }
    if (rawText.length < 20) {
      warnings.push('Very little text was extracted from this DOCX file.');
    }

    return {
      format: 'docx',
      fileName,
      rawText,
      rawTextLength: rawText.length,
      pageCount: null,
      isLikelyScanned: false,
      warnings,
    };
  }

  if (format === 'odt') {
    const rawText = await extractTextFromOdt(buffer);
    if (rawText.length < 20) {
      warnings.push('Very little text was extracted from this ODT document.');
    }

    return {
      format: 'odt',
      fileName,
      rawText,
      rawTextLength: rawText.length,
      pageCount: null,
      isLikelyScanned: false,
      warnings,
    };
  }

  // TXT: check for binary/null-byte content before decoding
  if (buffer.includes(0x00)) {
    // Handle UTF-16LE BOM if present
    const isUtf16Le = buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe;
    if (!isUtf16Le) {
      throw new Error('The uploaded TXT file contains binary data and could not be decoded.');
    }
    const rawText = normalizeExtractedText(buffer.subarray(2).toString('utf16le'));
    return {
      format: 'txt',
      fileName,
      rawText,
      rawTextLength: rawText.length,
      pageCount: null,
      isLikelyScanned: false,
      warnings,
    };
  }

  const rawText = normalizeExtractedText(buffer.toString('utf8'));
  if (rawText.length < 20) {
    warnings.push('The uploaded text file contains very little content.');
  }

  return {
    format: 'txt',
    fileName,
    rawText,
    rawTextLength: rawText.length,
    pageCount: null,
    isLikelyScanned: false,
    warnings,
  };
}
