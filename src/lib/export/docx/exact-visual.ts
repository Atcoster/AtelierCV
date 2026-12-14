import { Document, ImageRun, Packer, Paragraph, convertMillimetersToTwip } from 'docx';
import type { CVDocument } from '@/types';
import { createPrintToken } from '@/lib/auth';
import { logger } from '@/lib/security';
import { buildPrintOriginCandidates } from '../pdf-playwright';
import { capturePrintPagesAsPngs } from '../playwright-capture';
import { exportVisualCvToDocx } from './visual-layout';

/** Packs rendered page PNG buffers edge-to-edge (0mm margins) into an identical DOCX. */
export async function packPagePngsIntoDocx(
  pagePngs: Buffer[],
  paperSize: { widthMm: number; heightMm: number },
): Promise<Buffer> {
  const widthPx = Math.round((paperSize.widthMm / 25.4) * 96);
  const heightPx = Math.round((paperSize.heightMm / 25.4) * 96);

  const children = pagePngs.map(
    (pngBuf, idx) =>
      new Paragraph({
        pageBreakBefore: idx > 0,
        spacing: { before: 0, after: 0, line: 240 },
        children: [
          new ImageRun({
            type: 'png',
            data: pngBuf,
            transformation: { width: widthPx, height: heightPx },
          }),
        ],
      }),
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(paperSize.widthMm),
              height: convertMillimetersToTwip(paperSize.heightMm),
            },
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

/**
 * Captures the live rendered CV pages at ~288 DPI and embeds them full-bleed into Word (.docx)
 * for 100% visual identity; falls back cleanly to editable visual tables if no browser is available.
 */
export async function exportExactVisualCvToDocx(input: {
  cv: CVDocument;
  baseUrls?: string[];
  userId?: string;
}): Promise<{ buffer: Buffer; engine: 'exact-visual' | 'editable-visual-fallback' }> {
  const { cv, baseUrls, userId } = input;
  const origins = buildPrintOriginCandidates({ baseUrls });
  const token = createPrintToken({
    resourceType: 'cv',
    resourceId: cv.id,
    userId: cv.userId,
  });

  const params = new URLSearchParams({ token });
  const fmt = cv.designConfig.paperSize.format;
  if (fmt === 'A4' || fmt === 'Letter') params.set('paper', fmt);
  if (cv.designConfig.documentLocale) params.set('locale', cv.designConfig.documentLocale);
  const printPath = `/print/cv/${encodeURIComponent(cv.id)}?${params.toString()}`;

  try {
    const pngs = await capturePrintPagesAsPngs({
      printPath,
      origins,
      widthMm: cv.designConfig.paperSize.widthMm,
      heightMm: cv.designConfig.paperSize.heightMm,
      scale: 3,
    });
    const buffer = await packPagePngsIntoDocx(pngs, cv.designConfig.paperSize);
    return { buffer, engine: 'exact-visual' };
  } catch (err) {
    logger.warn('Exact-visual DOCX capture unavailable; using editable visual fallback', {
      cvId: cv.id,
      reason: err instanceof Error ? err.message : 'Unknown error',
    });
    const buffer = await exportVisualCvToDocx(cv, { userId });
    return { buffer, engine: 'editable-visual-fallback' };
  }
}
