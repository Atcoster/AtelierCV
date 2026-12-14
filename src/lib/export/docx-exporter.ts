import type { Paragraph } from 'docx';
import type { CoverLetter, CVDesignConfig, CVDocument } from '@/types';
import { renderCoverLetterToDocx } from './docx/cover-letter';
import { appendDocxCoreSection } from './docx/cv-sections-core';
import { appendDocxCustomSection } from './docx/cv-sections-custom';
import { appendDocxSecondarySection } from './docx/cv-sections-secondary';
import { exportExactVisualCvToDocx } from './docx/exact-visual';
import { exportVisualCvToDocx } from './docx/visual-layout';
import {
  createDocxTheme,
  makeTextParagraph,
  packDocxDocument,
} from './docx/style';
import { collectCvContactItems, createCvExportContext } from './shared';

export type DocxExportMode = 'exact' | 'visual' | 'ats';

export interface ExportCvToDocxOptions {
  mode?: DocxExportMode;
  userId?: string;
  baseUrls?: string[];
}

export async function exportCvToDocxWithMeta(
  cv: CVDocument,
  options: ExportCvToDocxOptions = {},
): Promise<{
  buffer: Buffer;
  engine: 'exact-visual' | 'editable-visual-fallback' | 'editable-visual' | 'ats-linear';
}> {
  const effectiveMode: DocxExportMode =
    options.mode ?? (cv.designConfig.atsFriendlyMode ? 'ats' : 'visual');

  if (effectiveMode === 'exact') {
    return exportExactVisualCvToDocx({
      cv,
      baseUrls: options.baseUrls,
      userId: options.userId,
    });
  }

  if (effectiveMode === 'visual') {
    const buffer = await exportVisualCvToDocx(cv, { userId: options.userId });
    return { buffer, engine: 'editable-visual' };
  }

  const ctx = createCvExportContext(cv);
  const p = ctx.profile;
  const design = cv.designConfig;
  const theme = createDocxTheme(design);

  const children: Paragraph[] = [
    makeTextParagraph(theme, p.personalDetails.fullName || cv.title, {
      alignment: theme.alignment,
      after: 60,
      bold: true,
      font: theme.headingFont,
      size: theme.titleSize,
      color: theme.headingColor,
    }),
  ];

  if (p.headline) {
    children.push(
      makeTextParagraph(theme, p.headline, {
        alignment: theme.alignment,
        after: 80,
        size: theme.itemHeadingSize,
        color: theme.accentColor,
      }),
    );
  }

  const contactLine = collectCvContactItems(p).join('  •  ');
  if (contactLine) {
    children.push(
      makeTextParagraph(theme, contactLine, {
        alignment: theme.alignment,
        after: 180,
        size: theme.contactSize,
        color: theme.mutedColor,
        borderColor: theme.dividerColor,
        borderSize: 6,
      }),
    );
  }

  for (const key of ctx.visibleSectionKeys) {
    if (appendDocxCoreSection(key, ctx, theme, children)) continue;
    if (appendDocxSecondarySection(key, ctx, theme, children)) continue;
    appendDocxCustomSection(key, ctx, theme, children);
  }

  const buffer = await packDocxDocument(children, design.paperSize, design.layout.marginsMm);
  return { buffer, engine: 'ats-linear' };
}

export async function exportCvToDocx(
  cv: CVDocument,
  options: ExportCvToDocxOptions = {},
): Promise<Buffer> {
  const { buffer } = await exportCvToDocxWithMeta(cv, options);
  return buffer;
}

export async function exportCoverLetterToDocx(
  letter: CoverLetter,
  design?: CVDesignConfig,
): Promise<Buffer> {
  return renderCoverLetterToDocx(letter, design);
}
