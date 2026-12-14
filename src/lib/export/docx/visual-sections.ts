import { Paragraph } from 'docx';
import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import { formatLocalizedDateRange, getLocalizedSectionTitle } from '../localization';
import {
  formatEducationHeading,
  formatEducationHonorsGpa,
  formatLanguagesSummary,
  formatTechnologiesLine,
  type CvExportContext,
} from '../shared';
import { appendDocxCustomSection } from './cv-sections-custom';
import { appendDocxSecondarySection } from './cv-sections-secondary';
import {
  createHeadingDateRow,
  makeRun,
  makeSectionTitleParagraph,
  makeTextParagraph,
  type DocxSectionChild,
  type DocxTheme,
} from './style';

function appendVisualWorkAndEducation(
  key: string,
  ctx: CvExportContext,
  theme: DocxTheme,
  colWidthTwips: number,
  out: DocxSectionChild[],
): boolean {
  const { profile: p, locale, metaLabels } = ctx;
  const useDateColumns = colWidthTwips >= 4300;

  if (key === 'workExperience') {
    if (p.workExperience.length === 0) return true;
    out.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('workExperience', locale)));
    for (const exp of p.workExperience) {
      const dates = formatLocalizedDateRange(exp.startDate, exp.endDate, exp.isCurrent, locale);
      const location = formatLocationWithWorkMode(exp.location, exp.workMode, locale);
      const leftRuns = [
        makeRun(theme, exp.role, { bold: true, size: theme.itemHeadingSize, color: theme.headingColor }),
        makeRun(theme, ` — ${exp.company}${location ? `, ${location}` : ''}`, { size: theme.bodySize }),
      ];
      if (useDateColumns) {
        out.push(createHeadingDateRow(theme, colWidthTwips, leftRuns, dates, { before: 70, after: 20 }));
      } else {
        out.push(
          new Paragraph({
            spacing: { before: 70, after: 20 },
            children: [
              ...leftRuns,
              ...(dates ? [makeRun(theme, ` (${dates})`, { size: theme.metaSize, color: theme.mutedColor })] : []),
            ],
          }),
        );
      }
      if (exp.summary) out.push(makeTextParagraph(theme, exp.summary, { after: 35 }));
      for (const bullet of exp.highlights) out.push(makeTextParagraph(theme, bullet, { bullet: true, after: 30 }));
      if (exp.technologies.length > 0) {
        out.push(
          makeTextParagraph(theme, formatTechnologiesLine(exp.technologies, metaLabels), {
            size: theme.metaSize,
            color: theme.mutedColor,
            after: 40,
          }),
        );
      }
    }
    return true;
  }

  if (key === 'education') {
    if (p.education.length === 0) return true;
    out.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('education', locale)));
    for (const edu of p.education) {
      const dates = formatLocalizedDateRange(edu.startDate, edu.endDate, false, locale);
      const leftRuns = [
        makeRun(theme, formatEducationHeading(edu, metaLabels), {
          bold: true,
          size: theme.itemHeadingSize,
          color: theme.headingColor,
        }),
        makeRun(theme, ` — ${edu.institution}${edu.location ? `, ${edu.location}` : ''}`, { size: theme.bodySize }),
      ];
      if (useDateColumns) {
        out.push(createHeadingDateRow(theme, colWidthTwips, leftRuns, dates, { before: 50, after: 20 }));
      } else {
        out.push(
          new Paragraph({
            spacing: { before: 50, after: 20 },
            children: [
              ...leftRuns,
              ...(dates ? [makeRun(theme, ` (${dates})`, { size: theme.metaSize, color: theme.mutedColor })] : []),
            ],
          }),
        );
      }
      const honors = formatEducationHonorsGpa(edu, metaLabels, '  •  ');
      if (honors) out.push(makeTextParagraph(theme, honors, { size: theme.gradeSize, color: theme.mutedColor, after: 20 }));
    }
    return true;
  }

  return false;
}

/** Appends styled sections into `out` within a column of `colWidthTwips`. */
export function renderVisualDocxSections(
  keys: string[],
  ctx: CvExportContext,
  theme: DocxTheme,
  colWidthTwips: number,
  out: DocxSectionChild[],
): void {
  const { profile: p, locale, metaLabels } = ctx;
  const fallbackParagraphs: Paragraph[] = [];

  for (const key of keys) {
    if (appendVisualWorkAndEducation(key, ctx, theme, colWidthTwips, out)) continue;

    if (key === 'skills') {
      if (p.skills.length === 0) continue;
      out.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('skills', locale)));
      if (colWidthTwips < 4200) {
        for (const sk of p.skills) out.push(makeTextParagraph(theme, sk.name, { bullet: true, after: 20 }));
      } else {
        out.push(makeTextParagraph(theme, p.skills.map((s) => s.name).join('  •  '), { after: 70 }));
      }
      continue;
    }

    if (key === 'languages' && colWidthTwips < 4200) {
      if (p.languages.length === 0) continue;
      out.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('languages', locale)));
      for (const lang of p.languages) out.push(makeTextParagraph(theme, formatLanguagesSummary([lang], locale, ''), { after: 25 }));
      continue;
    }

    if (key === 'summary') {
      if (!p.summary.trim()) continue;
      out.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('summary', locale)));
      out.push(makeTextParagraph(theme, p.summary.trim(), { after: 80 }));
      continue;
    }

    if (key === 'projects') {
      if (p.projects.length === 0) continue;
      out.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('projects', locale)));
      for (const proj of p.projects) {
        const projDates = formatLocalizedDateRange(proj.startDate, proj.endDate, false, locale);
        const leftRuns = [
          makeRun(theme, proj.name, { bold: true, size: theme.itemHeadingSize, color: theme.headingColor }),
          ...(proj.role ? [makeRun(theme, ` — ${proj.role}`, { color: theme.mutedColor })] : []),
        ];
        if (colWidthTwips >= 4300) {
          out.push(createHeadingDateRow(theme, colWidthTwips, leftRuns, projDates, { before: 50, after: 20 }));
        } else {
          out.push(new Paragraph({ spacing: { before: 50, after: 20 }, children: leftRuns }));
        }
        if (proj.url) out.push(makeTextParagraph(theme, proj.url, { size: theme.metaSize, color: theme.accentColor, after: 20 }));
        if (proj.summary) out.push(makeTextParagraph(theme, proj.summary, { after: 30 }));
        for (const h of proj.highlights) out.push(makeTextParagraph(theme, h, { bullet: true, after: 25 }));
        if (proj.technologies.length > 0) {
          out.push(makeTextParagraph(theme, formatTechnologiesLine(proj.technologies, metaLabels), { size: theme.metaSize, color: theme.mutedColor, after: 35 }));
        }
      }
      continue;
    }

    const secondaryParagraphs: Paragraph[] = [];
    if (appendDocxSecondarySection(key, ctx, theme, secondaryParagraphs)) {
      out.push(...secondaryParagraphs);
      continue;
    }
    appendDocxCustomSection(key, ctx, theme, fallbackParagraphs);
    while (fallbackParagraphs.length > 0) out.push(fallbackParagraphs.shift()!);
  }
}
