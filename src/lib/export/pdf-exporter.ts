import type { CoverLetter, CVDesignConfig, CVDocument } from '@/types';
import { createPrintToken } from '@/lib/auth';
import { logger } from '@/lib/security';
import { buildPrintOriginCandidates, printPathWithPlaywright } from './pdf-playwright';
import { renderCoverLetterWithPdfLib, renderCvWithPdfLib } from './pdf/render-pdflib';

export { sanitizePdfAscii } from './pdf/ascii';
export { renderCoverLetterWithPdfLib, renderCvWithPdfLib } from './pdf/render-pdflib';

export async function exportCvToPdf(input: {
  cv: CVDocument;
  baseUrl?: string;
  baseUrls?: string[];
}): Promise<{ buffer: Buffer; engine: 'playwright' | 'pdf-lib-fallback' }> {
  const { cv, baseUrl, baseUrls } = input;
  const origins = buildPrintOriginCandidates({ baseUrl, baseUrls });
  const token = createPrintToken({
    resourceType: 'cv',
    resourceId: cv.id,
    userId: cv.userId,
  });

  const params = new URLSearchParams({ token });
  const format = cv.designConfig.paperSize.format;
  if (format === 'A4' || format === 'Letter') {
    params.set('paper', format);
  }
  if (cv.designConfig.documentLocale) {
    params.set('locale', cv.designConfig.documentLocale);
  }
  const printPath = `/print/cv/${encodeURIComponent(cv.id)}?${params.toString()}`;

  try {
    const buffer = await printPathWithPlaywright({
      printPath,
      origins,
      widthMm: cv.designConfig.paperSize.widthMm,
      heightMm: cv.designConfig.paperSize.heightMm,
    });
    return { buffer, engine: 'playwright' };
  } catch (err) {
    logger.warn('Playwright PDF print unavailable; using pdf-lib structured fallback', {
      cvId: cv.id,
      origins,
      reason: err instanceof Error ? err.message : 'Unknown error',
    });
    const buffer = await renderCvWithPdfLib(cv);
    return { buffer, engine: 'pdf-lib-fallback' };
  }
}

export async function exportCoverLetterToPdf(input: {
  coverLetter: CoverLetter;
  design?: CVDesignConfig;
  baseUrl?: string;
  baseUrls?: string[];
}): Promise<{ buffer: Buffer; engine: 'playwright' | 'pdf-lib-fallback' }> {
  const { coverLetter, design, baseUrl, baseUrls } = input;
  const paper = design?.paperSize ?? { format: 'A4', widthMm: 210, heightMm: 297 };
  const origins = buildPrintOriginCandidates({ baseUrl, baseUrls });
  const token = createPrintToken({
    resourceType: 'cover-letter',
    resourceId: coverLetter.id,
    userId: coverLetter.userId,
  });
  const printPath = `/print/cover-letter/${encodeURIComponent(coverLetter.id)}?token=${encodeURIComponent(token)}`;

  try {
    const buffer = await printPathWithPlaywright({
      printPath,
      origins,
      widthMm: paper.widthMm,
      heightMm: paper.heightMm,
    });
    return { buffer, engine: 'playwright' };
  } catch (err) {
    logger.warn('Playwright cover-letter print unavailable; using pdf-lib fallback', {
      coverLetterId: coverLetter.id,
      origins,
      reason: err instanceof Error ? err.message : 'Unknown error',
    });
    const buffer = await renderCoverLetterWithPdfLib(coverLetter, design);
    return { buffer, engine: 'pdf-lib-fallback' };
  }
}
