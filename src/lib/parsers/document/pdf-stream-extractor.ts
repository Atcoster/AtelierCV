import zlib from 'node:zlib';
import { PDFArray, PDFDocument, PDFName, PDFRawStream, PDFStream } from 'pdf-lib';
import {
  isPdfDelimiter,
  readPdfArrayToken,
  readPdfHexToken,
  readPdfLiteralToken,
} from './pdf-string-decoder';
import { normalizeExtractedText } from './text-utils';

const MAX_PDF_STREAM_BYTES = 10 * 1024 * 1024;

function extractTextFromContentStream(streamText: string): string {
  const parts: string[] = [];
  let i = 0;
  const len = streamText.length;
  let inText = false;
  let lastString = '';
  let lastArray: Array<string | number> = [];
  let recentNumbers: number[] = [];

  while (i < len) {
    const ch = streamText[i]!;
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\0') {
      i += 1;
      continue;
    }
    if (ch === '%') {
      while (i < len && streamText[i] !== '\n' && streamText[i] !== '\r') i += 1;
      continue;
    }
    if (ch === '(') {
      const lit = readPdfLiteralToken(streamText, i);
      if (inText) lastString = lit.value;
      i = lit.nextIndex;
      continue;
    }
    if (ch === '<') {
      if (streamText[i + 1] === '<') {
        i += 2;
        continue;
      }
      const hex = readPdfHexToken(streamText, i);
      if (inText) lastString = hex.value;
      i = hex.nextIndex;
      continue;
    }
    if (ch === '[') {
      const arr = readPdfArrayToken(streamText, i);
      if (inText) lastArray = arr.items;
      i = arr.nextIndex;
      continue;
    }
    if (ch === ']' || ch === '>' || ch === ')') {
      i += 1;
      continue;
    }
    if (ch === '/') {
      i += 1;
      while (i < len && !isPdfDelimiter(streamText[i]!)) i += 1;
      continue;
    }

    const start = i;
    while (i < len && !isPdfDelimiter(streamText[i]!)) i += 1;
    const token = streamText.slice(start, i);

    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(token)) {
      const num = Number(token);
      if (Number.isFinite(num)) {
        recentNumbers.push(num);
        if (recentNumbers.length > 6) recentNumbers.shift();
      }
      continue;
    }

    if (token === 'BT') {
      inText = true;
      lastString = '';
      lastArray = [];
      recentNumbers = [];
    } else if (token === 'ET') {
      if (inText) parts.push('\n');
      inText = false;
    } else if (inText) {
      if (token === 'Tj') {
        if (lastString) parts.push(lastString);
        lastString = '';
      } else if (token === "'" || token === '"') {
        parts.push('\n');
        if (lastString) parts.push(lastString);
        lastString = '';
      } else if (token === 'TJ') {
        for (const item of lastArray) {
          if (typeof item === 'string') parts.push(item);
          else if (item < -120) parts.push(' ');
        }
        lastArray = [];
      } else if (token === 'T*' || token === 'Tm') {
        parts.push('\n');
      } else if (token === 'Td' || token === 'TD') {
        const dy = recentNumbers[recentNumbers.length - 1] ?? 0;
        parts.push(Math.abs(dy) >= 2 ? '\n' : ' ');
      }
      recentNumbers = [];
    }
  }

  return parts.join('');
}

function inflatePdfStreamBytes(rawBytes: Uint8Array, isFlate: boolean): string {
  const buf = Buffer.from(rawBytes);
  if (isFlate) {
    try {
      return zlib.inflateSync(buf, { maxOutputLength: MAX_PDF_STREAM_BYTES }).toString('latin1');
    } catch {
      try {
        return zlib.inflateRawSync(buf, { maxOutputLength: MAX_PDF_STREAM_BYTES }).toString('latin1');
      } catch {
        return buf.toString('latin1');
      }
    }
  }
  // Even without explicit FlateDecode filter, check zlib header (0x78) safely
  if (buf.length >= 2 && buf[0] === 0x78 && (buf[1] === 0x9c || buf[1] === 0x01 || buf[1] === 0xda)) {
    try {
      return zlib.inflateSync(buf, { maxOutputLength: MAX_PDF_STREAM_BYTES }).toString('latin1');
    } catch {
      // Fallback to raw latin1
    }
  }
  return buf.toString('latin1');
}

export function extractTextFromPdfDocument(pdfDoc: PDFDocument): string {
  const pageTexts: string[] = [];

  const readStreamObj = (streamObj: unknown): string => {
    if (!(streamObj instanceof PDFStream)) return '';
    const rawBytes =
      streamObj instanceof PDFRawStream ? streamObj.contents : streamObj.getContents();
    const filterObj = streamObj.dict.lookup(PDFName.of('Filter'));
    let isFlate = false;
    if (filterObj instanceof PDFName) {
      isFlate = filterObj === PDFName.of('FlateDecode');
    } else if (filterObj instanceof PDFArray) {
      for (let k = 0; k < filterObj.size(); k += 1) {
        if (filterObj.lookup(k) === PDFName.of('FlateDecode')) {
          isFlate = true;
          break;
        }
      }
    }
    const decodedStream = inflatePdfStreamBytes(rawBytes, isFlate);
    return extractTextFromContentStream(decodedStream);
  };

  for (const page of pdfDoc.getPages()) {
    const contents = page.node.Contents();
    if (!contents) continue;
    const chunks: string[] = [];
    if (contents instanceof PDFArray) {
      for (let i = 0; i < contents.size(); i += 1) {
        chunks.push(readStreamObj(contents.lookup(i)));
      }
    } else {
      chunks.push(readStreamObj(contents));
    }
    const combined = chunks.join('\n').trim();
    if (combined) pageTexts.push(combined);
  }

  return normalizeExtractedText(pageTexts.join('\n\n'));
}
