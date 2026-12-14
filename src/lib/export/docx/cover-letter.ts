import type { Paragraph } from 'docx';
import type { CoverLetter, CVDesignConfig } from '@/types';
import { resolveCoverLetterLocale, resolveCoverLetterText } from '../localization';
import { collectCoverLetterContactItems } from '../shared';
import {
  createDocxTheme,
  makeTextParagraph,
  packDocxDocument,
  ptToHalfPoints,
} from './style';

export async function renderCoverLetterToDocx(
  letter: CoverLetter,
  design?: CVDesignConfig,
): Promise<Buffer> {
  const c = letter.content;
  const locale = resolveCoverLetterLocale(letter, design);
  const resolved = resolveCoverLetterText(letter, locale);
  const paper = design?.paperSize ?? { format: 'A4', widthMm: 210, heightMm: 297 };
  const theme = createDocxTheme(design);

  const children: Paragraph[] = [];

  if (c.senderName) {
    children.push(
      makeTextParagraph(theme, c.senderName, {
        bold: true,
        font: theme.headingFont,
        size: ptToHalfPoints(16),
        color: theme.headingColor,
        after: 40,
      }),
    );
  }

  const contact = collectCoverLetterContactItems(letter).join('  •  ');
  if (contact) {
    children.push(
      makeTextParagraph(theme, contact, {
        size: ptToHalfPoints(9.5),
        color: theme.mutedColor,
        after: 180,
        borderColor: theme.accentColor,
        borderSize: 6,
      }),
    );
  }

  for (const metaLine of [resolved.dateLine, resolved.recipientTitle, letter.companyName].filter(
    Boolean,
  )) {
    children.push(makeTextParagraph(theme, metaLine, { color: theme.mutedColor, after: 40 }));
  }

  if (resolved.reLine) {
    children.push(
      makeTextParagraph(theme, resolved.reLine, {
        bold: true,
        color: theme.headingColor,
        before: 40,
        after: 80,
      }),
    );
  }

  if (resolved.salutation) {
    children.push(
      makeTextParagraph(theme, resolved.salutation, {
        bold: true,
        color: theme.headingColor,
        before: 140,
        after: 120,
      }),
    );
  }

  for (const para of [c.openingParagraph, ...c.bodyParagraphs, c.closingParagraph].filter(
    Boolean,
  )) {
    children.push(makeTextParagraph(theme, para, { after: 140 }));
  }

  if (resolved.signOff) {
    children.push(makeTextParagraph(theme, resolved.signOff, { before: 100, after: 40 }));
  }

  if (c.signatureName) {
    children.push(
      makeTextParagraph(theme, c.signatureName, {
        bold: true,
        font: theme.headingFont,
        size: ptToHalfPoints(11.5),
        color: theme.headingColor,
      }),
    );
  }

  return packDocxDocument(children, paper, { top: 18, right: 18, bottom: 18, left: 18 });
}
