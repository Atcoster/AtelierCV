import {
  AlignmentType,
  BorderStyle,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  WidthType,
} from 'docx';
import { makeRun, type DocxSectionChild } from './primitives';
import { stripHash, type DocxTheme } from './theme';

export const FIXED_ZERO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' },
};

/** Word requires every table cell to contain at least one Paragraph node. */
export function ensureNonEmptyCellChildren(children: DocxSectionChild[]): DocxSectionChild[] {
  return children.length > 0 ? children : [new Paragraph({ text: '' })];
}

export function createShadedCell({
  children,
  widthTwips,
  fillHex,
  paddingTwips = { top: 140, bottom: 140, left: 180, right: 180 },
}: {
  children: DocxSectionChild[];
  widthTwips: number;
  fillHex?: string;
  paddingTwips?: { top: number; bottom: number; left: number; right: number };
}): TableCell {
  return new TableCell({
    width: { size: Math.max(240, Math.round(widthTwips)), type: WidthType.DXA },
    margins: paddingTwips,
    borders: {
      top: FIXED_ZERO_BORDERS.top,
      bottom: FIXED_ZERO_BORDERS.bottom,
      left: FIXED_ZERO_BORDERS.left,
      right: FIXED_ZERO_BORDERS.right,
    },
    ...(fillHex
      ? {
          shading: {
            type: ShadingType.CLEAR,
            color: 'auto',
            fill: stripHash(fillHex, 'FFFFFF'),
          },
        }
      : {}),
    children: ensureNonEmptyCellChildren(children),
  });
}

export function createLayoutTable({
  rows,
  columnWidthsTwips,
}: {
  rows: TableRow[];
  columnWidthsTwips: number[];
}): Table {
  const safeWidths = columnWidthsTwips.map((w) => Math.max(240, Math.round(w)));
  const totalWidth = safeWidths.reduce((sum, w) => sum + w, 0);
  return new Table({
    layout: TableLayoutType.FIXED,
    width: { size: totalWidth, type: WidthType.DXA },
    columnWidths: safeWidths,
    borders: FIXED_ZERO_BORDERS,
    rows,
  });
}

/** Renders a left heading and right-aligned date/meta label inside a borderless 2-col table. */
export function createHeadingDateRow(
  theme: DocxTheme,
  totalWidthTwips: number,
  leftRuns: ReturnType<typeof makeRun>[],
  rightText?: string,
  opts: { before?: number; after?: number; rightColor?: string } = {},
): Table | Paragraph {
  if (!rightText?.trim()) {
    return new Paragraph({
      keepNext: true,
      spacing: { before: opts.before ?? 80, after: opts.after ?? 24 },
      children: leftRuns,
    });
  }
  const dateCol = Math.min(2600, Math.round(totalWidthTwips * 0.28));
  const titleCol = Math.max(600, totalWidthTwips - dateCol);
  return createLayoutTable({
    columnWidthsTwips: [titleCol, dateCol],
    rows: [
      new TableRow({
        children: [
          createShadedCell({
            widthTwips: titleCol,
            paddingTwips: { top: opts.before ?? 60, bottom: opts.after ?? 20, left: 0, right: 80 },
            children: [new Paragraph({ keepNext: true, children: leftRuns })],
          }),
          createShadedCell({
            widthTwips: dateCol,
            paddingTwips: { top: opts.before ?? 60, bottom: opts.after ?? 20, left: 40, right: 0 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                keepNext: true,
                children: [
                  makeRun(theme, rightText.trim(), {
                    size: theme.metaSize,
                    color: opts.rightColor ?? theme.mutedColor,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
