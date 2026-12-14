import { Paragraph } from 'docx';
import {
  formatLocalizedCvDate,
  formatLocalizedDateRange,
  getLocalizedSectionTitle,
} from '../localization';
import {
  formatLanguagesSummary,
  formatRecommendationAttribution,
  type CvExportContext,
} from '../shared';
import {
  makeRun,
  makeSectionTitleParagraph,
  makeTextParagraph,
  type DocxTheme,
} from './style';

export function appendDocxSecondarySection(
  key: string,
  ctx: CvExportContext,
  theme: DocxTheme,
  children: Paragraph[],
): boolean {
  const { profile: p, locale } = ctx;

  if (key === 'certifications') {
    if (p.certifications.length === 0) return true;
    children.push(
      makeSectionTitleParagraph(theme, getLocalizedSectionTitle('certifications', locale)),
    );
    for (const cert of p.certifications) {
      const issueLabel = cert.issueDate ? formatLocalizedCvDate(cert.issueDate, locale) : '';
      children.push(
        makeTextParagraph(
          theme,
          `${cert.name}${cert.issuer ? ` — ${cert.issuer}` : ''}${issueLabel ? ` (${issueLabel})` : ''}`,
          { bullet: true, after: 35 },
        ),
      );
    }
    return true;
  }

  if (key === 'languages') {
    if (p.languages.length === 0) return true;
    children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('languages', locale)));
    children.push(
      makeTextParagraph(theme, formatLanguagesSummary(p.languages, locale, '  •  '), {
        after: 80,
      }),
    );
    return true;
  }

  if (key === 'volunteer') {
    if (p.volunteer.length === 0) return true;
    children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('volunteer', locale)));
    for (const vol of p.volunteer) {
      const volDates = formatLocalizedDateRange(vol.startDate, vol.endDate, false, locale);
      children.push(
        new Paragraph({
          spacing: { before: 40, after: 30 },
          children: [
            makeRun(theme, `${vol.role} — ${vol.organization}`, {
              bold: true,
              color: theme.headingColor,
            }),
            ...(vol.cause
              ? [makeRun(theme, ` (${vol.cause})`, { color: theme.mutedColor })]
              : []),
            ...(volDates
              ? [
                  makeRun(theme, `   (${volDates})`, {
                    size: theme.metaSize,
                    color: theme.mutedColor,
                  }),
                ]
              : []),
          ],
        }),
      );
      if (vol.summary) children.push(makeTextParagraph(theme, vol.summary, { after: 30 }));
      for (const h of vol.highlights) {
        children.push(makeTextParagraph(theme, h, { bullet: true, after: 30 }));
      }
    }
    return true;
  }

  if (key === 'recommendations') {
    if (p.recommendations.length === 0) return true;
    children.push(
      makeSectionTitleParagraph(theme, getLocalizedSectionTitle('recommendations', locale)),
    );
    for (const rec of p.recommendations) {
      children.push(
        makeTextParagraph(theme, `"${rec.quote}" — ${formatRecommendationAttribution(rec)}`, {
          italics: true,
          after: 60,
        }),
      );
    }
    return true;
  }

  if (key === 'additionalSections') {
    if (p.additionalSections.length === 0) return true;
    for (const sec of p.additionalSections) {
      children.push(makeSectionTitleParagraph(theme, sec.title));
      for (const item of sec.items) {
        const itemDate = item.date ? formatLocalizedCvDate(item.date, locale) : '';
        children.push(
          makeTextParagraph(
            theme,
            `${item.title}${item.subtitle ? ` — ${item.subtitle}` : ''}${itemDate ? ` (${itemDate})` : ''}`,
            { bullet: true, bold: true, color: theme.headingColor, after: 25 },
          ),
        );
        if (item.description) {
          children.push(makeTextParagraph(theme, item.description, { after: 25 }));
        }
        if (item.url) {
          children.push(
            makeTextParagraph(theme, item.url, {
              size: theme.metaSize,
              color: theme.accentColor,
              after: 30,
            }),
          );
        }
      }
    }
    return true;
  }

  return false;
}
