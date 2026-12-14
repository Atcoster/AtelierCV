import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { CoverLetter, CVDesignConfig, CVDocument } from '@/types';
import { resolveCoverLetterLocale, resolveCoverLetterText } from '../localization';
import {
  collectCoverLetterContactItems,
  collectCvContactItems,
  createCvExportContext,
} from '../shared';
import { mmToPoints, sanitizePdfAscii, wrapTextLines } from './ascii';
import { renderPdfCoreSection } from './cv-sections-core';
import { renderPdfExtraSection } from './cv-sections-extra';
import { createPdfWriter } from './writer';

export async function renderCvWithPdfLib(cv: CVDocument): Promise<Buffer> {
  const writer = await createPdfWriter(
    cv.designConfig.paperSize,
    cv.designConfig.layout.marginsMm,
  );
  const ctx = createCvExportContext(cv);
  const p = ctx.profile;

  writer.drawTextLine(p.personalDetails.fullName || cv.title, {
    size: 18,
    bold: true,
    color: [0.09, 0.09, 0.07],
    gapAfter: 3,
  });

  if (p.headline) {
    writer.drawTextLine(p.headline, { size: 11, color: [0.11, 0.26, 0.2], gapAfter: 4 });
  }

  const contact = collectCvContactItems(p).join(' | ');
  if (contact) {
    writer.drawTextLine(contact, { size: 9, color: [0.35, 0.33, 0.3], gapAfter: 10 });
  }

  for (const key of ctx.visibleSectionKeys) {
    if (!renderPdfCoreSection(key, ctx, writer)) {
      renderPdfExtraSection(key, ctx, writer);
    }
  }

  return writer.save();
}

export async function renderCoverLetterWithPdfLib(
  letter: CoverLetter,
  design?: CVDesignConfig,
): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const bodyFont = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

  const paper = design?.paperSize ?? { format: 'A4', widthMm: 210, heightMm: 297 };
  const widthPt = mmToPoints(paper.widthMm);
  const heightPt = mmToPoints(paper.heightMm);
  const margin = mmToPoints(18);
  const maxChars = Math.max(55, Math.floor((widthPt - margin * 2) / 5.4));

  let page = doc.addPage([widthPt, heightPt]);
  let y = heightPt - margin;

  const drawBlock = (text: string, opts: { size?: number; bold?: boolean; gap?: number } = {}) => {
    const size = opts.size ?? 10.5;
    const lh = size * 1.45;
    for (const line of wrapTextLines(sanitizePdfAscii(text), maxChars)) {
      if (y - lh < margin) {
        page = doc.addPage([widthPt, heightPt]);
        y = heightPt - margin;
      }
      page.drawText(line, {
        x: margin,
        y: y - size,
        size,
        font: opts.bold ? boldFont : bodyFont,
        color: rgb(0.1, 0.09, 0.08),
      });
      y -= lh;
    }
    y -= opts.gap ?? 6;
  };

  const c = letter.content;
  const locale = resolveCoverLetterLocale(letter, design);
  const resolved = resolveCoverLetterText(letter, locale);
  if (c.senderName) drawBlock(c.senderName, { size: 15, bold: true, gap: 2 });
  const contact = collectCoverLetterContactItems(letter).join(' | ');
  if (contact) drawBlock(contact, { size: 9.5, gap: 14 });
  if (resolved.dateLine) drawBlock(resolved.dateLine, { size: 10, gap: 4 });
  if (resolved.recipientTitle) drawBlock(resolved.recipientTitle, { size: 10, gap: 2 });
  if (letter.companyName) drawBlock(letter.companyName, { size: 10, gap: 4 });
  if (resolved.reLine) drawBlock(resolved.reLine, { size: 10, bold: true, gap: 12 });
  if (resolved.salutation) drawBlock(resolved.salutation, { size: 10.5, bold: true, gap: 10 });
  if (c.openingParagraph) drawBlock(c.openingParagraph, { size: 10.5, gap: 10 });
  for (const p of c.bodyParagraphs) {
    drawBlock(p, { size: 10.5, gap: 10 });
  }
  if (c.closingParagraph) drawBlock(c.closingParagraph, { size: 10.5, gap: 12 });
  if (resolved.signOff) drawBlock(resolved.signOff, { size: 10.5, gap: 4 });
  if (c.signatureName) drawBlock(c.signatureName, { size: 11, bold: true, gap: 0 });

  const bytes = await doc.save();
  return Buffer.from(bytes);
}
