import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  Packer,
  Paragraph,
  Table,
  TextRun,
} from 'docx';
import type { DocxTheme } from './theme';

export type DocxSectionChild = Paragraph | Table;

export interface TextRunOptions {
  font?: string;
  size?: number;
  color?: string;
  bold?: boolean;
  italics?: boolean;
}

export function makeRun(theme: DocxTheme, text: string, opts: TextRunOptions = {}): TextRun {
  return new TextRun({
    text,
    bold: opts.bold,
    italics: opts.italics,
    font: opts.font ?? theme.bodyFont,
    size: opts.size ?? theme.bodySize,
    color: opts.color ?? theme.bodyColor,
  });
}

export interface TextParagraphOptions extends TextRunOptions {
  before?: number;
  after?: number;
  bullet?: boolean;
  alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
  borderColor?: string;
  borderSize?: number;
  keepNext?: boolean;
  keepLines?: boolean;
}

export function makeTextParagraph(
  theme: DocxTheme,
  text: string,
  opts: TextParagraphOptions = {},
): Paragraph {
  return new Paragraph({
    ...(opts.alignment !== undefined ? { alignment: opts.alignment } : {}),
    ...(opts.bullet ? { bullet: { level: 0 } } : {}),
    ...(opts.keepNext ? { keepNext: true } : {}),
    ...(opts.keepLines ? { keepLines: true } : {}),
    ...(opts.before !== undefined || opts.after !== undefined
      ? { spacing: { before: opts.before, after: opts.after } }
      : {}),
    ...(opts.borderColor
      ? {
          border: {
            bottom: {
              style: BorderStyle.SINGLE,
              size: opts.borderSize ?? 4,
              color: opts.borderColor,
            },
          },
        }
      : {}),
    children: [makeRun(theme, text, opts)],
  });
}

export function makeSectionTitleParagraph(theme: DocxTheme, title: string): Paragraph {
  const label = theme.uppercaseHeadings ? title.toUpperCase() : title;
  return makeTextParagraph(theme, label, {
    bold: true,
    font: theme.headingFont,
    size: theme.sectionHeadingSize,
    color: theme.accentColor,
    before: 180,
    after: 80,
    borderColor: theme.dividerColor,
    borderSize: 4,
    keepNext: true,
    keepLines: true,
  });
}

export interface PackDocxOptions {
  titlePage?: boolean;
  topMarginMm?: number;
  bottomMarginMm?: number;
  leftMarginMm?: number;
  rightMarginMm?: number;
}

export async function packDocxDocument(
  children: DocxSectionChild[],
  paperSize: { widthMm: number; heightMm: number },
  marginsMm: { top: number; right: number; bottom: number; left: number },
  opts: PackDocxOptions = {},
): Promise<Buffer> {
  const doc = new Document({
    sections: [
      {
        properties: {
          ...(opts.titlePage ? { titlePage: true } : {}),
          page: {
            size: {
              width: convertMillimetersToTwip(paperSize.widthMm),
              height: convertMillimetersToTwip(paperSize.heightMm),
            },
            margin: {
              top: convertMillimetersToTwip(opts.topMarginMm ?? marginsMm.top),
              right: convertMillimetersToTwip(opts.rightMarginMm ?? marginsMm.right),
              bottom: convertMillimetersToTwip(opts.bottomMarginMm ?? marginsMm.bottom),
              left: convertMillimetersToTwip(opts.leftMarginMm ?? marginsMm.left),
            },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBuffer(doc);
}
