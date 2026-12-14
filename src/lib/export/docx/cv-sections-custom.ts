import { Paragraph } from 'docx';
import { getLocalizedSectionTitle } from '../localization';
import {
  formatInterestsSummary,
  resolveCustomSection,
  type CvExportContext,
} from '../shared';
import {
  makeRun,
  makeSectionTitleParagraph,
  makeTextParagraph,
  type DocxTheme,
} from './style';

export function appendDocxCustomSection(
  key: string,
  ctx: CvExportContext,
  theme: DocxTheme,
  children: Paragraph[],
): void {
  const { profile: p, locale, customById } = ctx;

  if (key === 'keyAchievements' && (p.keyAchievements?.length ?? 0) > 0) {
    children.push(
      makeSectionTitleParagraph(theme, getLocalizedSectionTitle('keyAchievements', locale)),
    );
    for (const ach of p.keyAchievements ?? []) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 30 },
          children: [
            makeRun(theme, ach.title, { bold: true, color: theme.headingColor }),
            ...(ach.metric
              ? [makeRun(theme, ` — ${ach.metric}`, { bold: true, color: theme.accentColor })]
              : []),
            ...(ach.description ? [makeRun(theme, `: ${ach.description}`)] : []),
          ],
        }),
      );
    }
  } else if (key === 'strengths' && (p.strengths?.length ?? 0) > 0) {
    children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('strengths', locale)));
    for (const str of p.strengths ?? []) {
      children.push(
        new Paragraph({
          spacing: { after: 35 },
          children: [
            makeRun(theme, str.title, { bold: true, color: theme.headingColor }),
            ...(str.description ? [makeRun(theme, ` — ${str.description}`)] : []),
          ],
        }),
      );
    }
  } else if (key === 'myTime' && (p.myTime?.length ?? 0) > 0) {
    children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('myTime', locale)));
    for (const slice of p.myTime ?? []) {
      children.push(
        makeTextParagraph(theme, `${slice.label} — ${slice.percentage}%`, { after: 25 }),
      );
    }
  } else if (key === 'lifePhilosophy' && p.lifePhilosophy?.quote?.trim()) {
    children.push(
      makeSectionTitleParagraph(theme, getLocalizedSectionTitle('lifePhilosophy', locale)),
    );
    children.push(
      makeTextParagraph(
        theme,
        `"${p.lifePhilosophy.quote.trim()}"${p.lifePhilosophy.author?.trim() ? ` — ${p.lifePhilosophy.author.trim()}` : ''}`,
        { italics: true, after: 60 },
      ),
    );
  } else if (key === 'interests' && (p.interests?.length ?? 0) > 0) {
    const interestText = formatInterestsSummary(p.interests);
    if (interestText) {
      children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('interests', locale)));
      children.push(makeTextParagraph(theme, interestText, { after: 60 }));
    }
  } else {
    const custom = resolveCustomSection(customById, key);
    if (custom) {
      children.push(makeSectionTitleParagraph(theme, custom.title));
      for (const item of custom.items) {
        children.push(
          new Paragraph({
            spacing: { before: 50, after: 30 },
            children: [
              makeRun(theme, item.heading, {
                bold: true,
                size: theme.itemHeadingSize,
                color: theme.headingColor,
              }),
              ...(item.subheading
                ? [makeRun(theme, ` — ${item.subheading}`, { color: theme.mutedColor })]
                : []),
              ...(item.dateRange
                ? [
                    makeRun(theme, `   (${item.dateRange})`, {
                      size: theme.metaSize,
                      color: theme.mutedColor,
                    }),
                  ]
                : []),
            ],
          }),
        );
        if (item.description) {
          children.push(makeTextParagraph(theme, item.description, { after: 35 }));
        }
        for (const b of item.bullets) {
          children.push(makeTextParagraph(theme, b, { bullet: true, after: 30 }));
        }
      }
    }
  }
}
