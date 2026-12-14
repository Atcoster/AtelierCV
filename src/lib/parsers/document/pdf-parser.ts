import { PDFDocument } from 'pdf-lib';
import pdfParse from 'pdf-parse';
import { extractTextFromPdfDocument } from './pdf-stream-extractor';
import { normalizeExtractedText } from './text-utils';
import type { DocumentParseResult } from './types';

const SCANNED_PDF_MIN_CHARS = 40;

export async function parsePdfDocument(
  buffer: Buffer,
  fileName: string,
): Promise<DocumentParseResult> {
  const warnings: string[] = [];
  let rawText = '';
  let pageCount: number | null = null;

  try {
    const parsed = await pdfParse(buffer);
    rawText = normalizeExtractedText(parsed.text ?? '');
    pageCount = typeof parsed.numpages === 'number' ? parsed.numpages : null;
  } catch (err) {
    // Fallback: load with pdf-lib and extract text directly from BT..ET content streams
    try {
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      pageCount = pdfDoc.getPageCount();
      rawText = extractTextFromPdfDocument(pdfDoc);
    } catch {
      throw new Error(
        `Could not extract readable text from this PDF (${err instanceof Error ? err.message : 'invalid PDF structure'}). Please re-export as a standard PDF or upload DOCX/ODT/TXT.`,
      );
    }
  }

  if (rawText.length < SCANNED_PDF_MIN_CHARS) {
    try {
      const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      if (pageCount === null) pageCount = pdfDoc.getPageCount();
      const streamText = extractTextFromPdfDocument(pdfDoc);
      if (streamText.length > rawText.length) {
        rawText = streamText;
      }
    } catch {
      // Keep existing rawText from pdf-parse if secondary pdf-lib inspection fails
    }
  }

  const alphanumericCount = rawText.replace(/[^a-zA-Z0-9\p{L}]/gu, '').length;
  const isLikelyScanned =
    rawText.length < SCANNED_PDF_MIN_CHARS || alphanumericCount < 25;

  if (isLikelyScanned) {
    warnings.push(
      'This PDF appears to be scanned or image-only because fewer than 40 readable characters were extracted. Please export a text-selectable PDF, upload a DOCX/ODT/TXT file, or paste your CV text directly.',
    );
  }

  return {
    format: 'pdf',
    fileName,
    rawText,
    rawTextLength: rawText.length,
    pageCount,
    isLikelyScanned,
    warnings,
  };
}
