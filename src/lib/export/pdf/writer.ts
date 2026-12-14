import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { CVDesignConfig } from '@/types';
import { mmToPoints, sanitizePdfAscii, wrapTextLines } from './ascii';

export interface PdfTextOptions {
  size?: number;
  bold?: boolean;
  color?: [number, number, number];
  gapAfter?: number;
}

export interface PdfWriter {
  drawTextLine: (text: string, opts?: PdfTextOptions) => void;
  drawSection: (title: string) => void;
  gap: (points: number) => void;
  save: () => Promise<Buffer>;
}

export async function createPdfWriter(
  paperSize: CVDesignConfig['paperSize'],
  marginsMm: CVDesignConfig['layout']['marginsMm'],
): Promise<PdfWriter> {
  const doc = await PDFDocument.create();
  const bodyFont = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);

  const widthPt = mmToPoints(paperSize.widthMm);
  const heightPt = mmToPoints(paperSize.heightMm);
  const marginLeft = mmToPoints(marginsMm.left);
  const marginRight = mmToPoints(marginsMm.right);
  const marginTop = mmToPoints(marginsMm.top);
  const marginBottom = mmToPoints(marginsMm.bottom);
  const maxWidth = widthPt - marginLeft - marginRight;
  const maxChars = Math.max(55, Math.floor(maxWidth / 5.2));

  let page = doc.addPage([widthPt, heightPt]);
  let y = heightPt - marginTop;

  const ensureSpace = (needed: number) => {
    if (y - needed < marginBottom) {
      page = doc.addPage([widthPt, heightPt]);
      y = heightPt - marginTop;
    }
  };

  const drawTextLine = (text: string, opts: PdfTextOptions = {}) => {
    const size = opts.size ?? 10;
    const lineHeight = size * 1.4;
    const safe = sanitizePdfAscii(text);
    const wrapped = wrapTextLines(safe, Math.max(40, Math.floor((maxChars * 10) / size)));
    for (const line of wrapped) {
      ensureSpace(lineHeight);
      page.drawText(line, {
        x: marginLeft,
        y: y - size,
        size,
        font: opts.bold ? boldFont : bodyFont,
        color: rgb(...(opts.color ?? [0.1, 0.09, 0.08])),
      });
      y -= lineHeight;
    }
    if (opts.gapAfter) y -= opts.gapAfter;
  };

  const drawSection = (title: string) => {
    ensureSpace(26);
    y -= 6;
    drawTextLine(title.toUpperCase(), {
      size: 10.5,
      bold: true,
      color: [0.11, 0.26, 0.2],
      gapAfter: 2,
    });
    page.drawLine({
      start: { x: marginLeft, y: y + 1 },
      end: { x: widthPt - marginRight, y: y + 1 },
      thickness: 0.7,
      color: rgb(0.84, 0.82, 0.77),
    });
    y -= 6;
  };

  return {
    drawTextLine,
    drawSection,
    gap: (points: number) => {
      y -= points;
    },
    save: async () => Buffer.from(await doc.save()),
  };
}
