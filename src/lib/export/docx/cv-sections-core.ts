import { Paragraph } from 'docx';
import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import { formatLocalizedDateRange, getLocalizedSectionTitle } from '../localization';
import {
  formatEducationHeading,
  formatEducationHonorsGpa,
  formatTechnologiesLine,
  type CvExportContext,
} from '../shared';
import {
  makeRun,
  makeSectionTitleParagraph,
  makeTextParagraph,
  type DocxTheme,
} from './style';

export function appendDocxCoreSection(
  key: string,
  ctx: CvExportContext,
  theme: DocxTheme,
  children: Paragraph[],
): boolean {
  const { profile: p, locale, metaLabels } = ctx;

  if (key === 'summary') {
    if (!p.summary.trim()) return true;
    children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('summary', locale)));
    children.push(makeTextParagraph(theme, p.summary.trim(), { after: 100 }));
    return true;
  }

  if (key === 'workExperience') {
    if (p.workExperience.length === 0) return true;
    children.push(
      makeSectionTitleParagraph(theme, getLocalizedSectionTitle('workExperience', locale)),
    );
    for (const exp of p.workExperience) {
      const dates = formatLocalizedDateRange(exp.startDate, exp.endDate, exp.isCurrent, locale);
      const locationLabel = formatLocationWithWorkMode(exp.location, exp.workMode, locale);
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 30 },
          children: [
            makeRun(theme, exp.role, {
              bold: true,
              size: theme.itemHeadingSize,
              color: theme.headingColor,
            }),
            makeRun(theme, ` — ${exp.company}${locationLabel ? `, ${locationLabel}` : ''}`, {
              size: theme.itemHeadingSize,
            }),
            ...(dates
              ? [makeRun(theme, `   (${dates})`, { size: theme.metaSize, color: theme.mutedColor })]
              : []),
          ],
        }),
      );
      if (exp.summary) children.push(makeTextParagraph(theme, exp.summary, { after: 40 }));
      for (const bullet of exp.highlights) {
        children.push(makeTextParagraph(theme, bullet, { bullet: true, after: 35 }));
      }
      if (exp.technologies.length > 0) {
        children.push(
          makeTextParagraph(theme, formatTechnologiesLine(exp.technologies, metaLabels), {
            size: theme.metaSize,
            color: theme.mutedColor,
            after: 45,
          }),
        );
      }
    }
    return true;
  }

  if (key === 'education') {
    if (p.education.length === 0) return true;
    children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('education', locale)));
    for (const edu of p.education) {
      const dates = formatLocalizedDateRange(edu.startDate, edu.endDate, false, locale);
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 30 },
          children: [
            makeRun(theme, formatEducationHeading(edu, metaLabels), {
              bold: true,
              size: theme.itemHeadingSize,
              color: theme.headingColor,
            }),
            makeRun(
              theme,
              ` — ${edu.institution}${edu.location ? `, ${edu.location}` : ''}${dates ? ` (${dates})` : ''}`,
            ),
          ],
        }),
      );
      const honorsAndGpa = formatEducationHonorsGpa(edu, metaLabels, '  •  ');
      if (honorsAndGpa) {
        children.push(
          makeTextParagraph(theme, honorsAndGpa, {
            size: theme.gradeSize,
            color: theme.mutedColor,
            after: 25,
          }),
        );
      }
      if (edu.coursework.length > 0) {
        children.push(
          makeTextParagraph(theme, `${metaLabels.coursework}: ${edu.coursework.join(', ')}`, {
            size: theme.metaSize,
            color: theme.mutedColor,
            after: 35,
          }),
        );
      }
    }
    return true;
  }

  if (key === 'skills') {
    if (p.skills.length === 0) return true;
    children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('skills', locale)));
    children.push(
      makeTextParagraph(theme, p.skills.map((s) => s.name).join('  •  '), { after: 80 }),
    );
    return true;
  }

  if (key === 'projects') {
    if (p.projects.length === 0) return true;
    children.push(makeSectionTitleParagraph(theme, getLocalizedSectionTitle('projects', locale)));
    for (const proj of p.projects) {
      const projDates = formatLocalizedDateRange(proj.startDate, proj.endDate, false, locale);
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 30 },
          children: [
            makeRun(theme, proj.name, {
              bold: true,
              size: theme.itemHeadingSize,
              color: theme.headingColor,
            }),
            ...(proj.role
              ? [makeRun(theme, ` — ${proj.role}`, { color: theme.mutedColor })]
              : []),
            ...(proj.organization
              ? [makeRun(theme, ` (${proj.organization})`, { color: theme.mutedColor })]
              : []),
            ...(projDates
              ? [
                  makeRun(theme, `   (${projDates})`, {
                    size: theme.metaSize,
                    color: theme.mutedColor,
                  }),
                ]
              : []),
          ],
        }),
      );
      if (proj.url) {
        children.push(
          makeTextParagraph(theme, proj.url, {
            size: theme.metaSize,
            color: theme.accentColor,
            after: 25,
          }),
        );
      }
      if (proj.summary) children.push(makeTextParagraph(theme, proj.summary, { after: 35 }));
      for (const h of proj.highlights) {
        children.push(makeTextParagraph(theme, h, { bullet: true, after: 30 }));
      }
      if (proj.technologies.length > 0) {
        children.push(
          makeTextParagraph(theme, formatTechnologiesLine(proj.technologies, metaLabels), {
            size: theme.metaSize,
            color: theme.mutedColor,
            after: 40,
          }),
        );
      }
    }
    return true;
  }

  return false;
}
