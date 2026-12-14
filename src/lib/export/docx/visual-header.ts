import { AlignmentType, Paragraph, type ImageRun } from 'docx';
import { collectCvContactItems, type CvExportContext } from '../shared';
import { makeTextParagraph, type DocxTheme } from './style';

/** Renders contact details stacked (for narrow sidebars) or inline (for banners). */
export function buildDocxContactChildren(
  ctx: CvExportContext,
  theme: DocxTheme,
  opts: { stacked?: boolean; centered?: boolean } = {},
): Paragraph[] {
  const items = collectCvContactItems(ctx.profile);
  if (items.length === 0) return [];
  if (!opts.stacked) {
    return [
      makeTextParagraph(theme, items.join('  •  '), {
        alignment: opts.centered ? AlignmentType.CENTER : theme.alignment,
        size: theme.contactSize,
        color: theme.mutedColor,
        after: 100,
      }),
    ];
  }
  return items.map((item, idx) =>
    makeTextParagraph(theme, item, {
      size: theme.contactSize,
      color: theme.bodyColor,
      after: idx === items.length - 1 ? 80 : 35,
    }),
  );
}

/** Builds header identity paragraphs (photo, full name, headline, optional contact). */
export function buildDocxIdentityHeader({
  ctx,
  fallbackTitle,
  theme,
  photoRun,
  includeContacts,
  stackedContacts = false,
  centered = false,
}: {
  ctx: CvExportContext;
  fallbackTitle: string;
  theme: DocxTheme;
  photoRun?: ImageRun | null;
  includeContacts: boolean;
  stackedContacts?: boolean;
  centered?: boolean;
}): Paragraph[] {
  const p = ctx.profile;
  const out: Paragraph[] = [];
  const align = centered ? AlignmentType.CENTER : theme.alignment;

  if (photoRun) {
    out.push(
      new Paragraph({
        alignment: align,
        spacing: { after: 90 },
        children: [photoRun],
      }),
    );
  }
  out.push(
    makeTextParagraph(theme, p.personalDetails.fullName || fallbackTitle, {
      alignment: align,
      after: 45,
      bold: true,
      font: theme.headingFont,
      size: theme.titleSize,
      color: theme.headingColor,
    }),
  );
  if (p.headline) {
    out.push(
      makeTextParagraph(theme, p.headline, {
        alignment: align,
        after: includeContacts ? 70 : 40,
        size: theme.itemHeadingSize,
        color: theme.accentColor,
      }),
    );
  }
  if (includeContacts) {
    out.push(
      ...buildDocxContactChildren(ctx, theme, {
        stacked: stackedContacts,
        centered,
      }),
    );
  }
  return out;
}
