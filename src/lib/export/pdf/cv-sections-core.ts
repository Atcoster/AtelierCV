import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import { formatLocalizedDateRange, getLocalizedSectionTitle } from '../localization';
import {
  formatEducationHeading,
  formatEducationHonorsGpa,
  formatTechnologiesLine,
  type CvExportContext,
} from '../shared';
import type { PdfWriter } from './writer';

const MUTED_COLOR: [number, number, number] = [0.35, 0.33, 0.3];
const ACCENT_COLOR: [number, number, number] = [0.11, 0.26, 0.2];

export function renderPdfCoreSection(
  key: string,
  ctx: CvExportContext,
  writer: PdfWriter,
): boolean {
  const { profile: p, locale, metaLabels } = ctx;

  if (key === 'summary') {
    if (!p.summary.trim()) return true;
    writer.drawSection(getLocalizedSectionTitle('summary', locale));
    writer.drawTextLine(p.summary, { size: 9.8, gapAfter: 6 });
    return true;
  }

  if (key === 'workExperience') {
    if (p.workExperience.length === 0) return true;
    writer.drawSection(getLocalizedSectionTitle('workExperience', locale));
    for (const exp of p.workExperience) {
      const dates = formatLocalizedDateRange(exp.startDate, exp.endDate, exp.isCurrent, locale);
      const locationLabel = formatLocationWithWorkMode(exp.location, exp.workMode, locale);
      writer.drawTextLine(
        `${exp.role} - ${exp.company}${locationLabel ? `, ${locationLabel}` : ''}${dates ? ` (${dates})` : ''}`,
        { size: 10.2, bold: true, gapAfter: 2 },
      );
      if (exp.summary) writer.drawTextLine(exp.summary, { size: 9.5, gapAfter: 2 });
      for (const h of exp.highlights) {
        writer.drawTextLine(`* ${h}`, { size: 9.5, gapAfter: 2 });
      }
      if (exp.technologies.length > 0) {
        writer.drawTextLine(formatTechnologiesLine(exp.technologies, metaLabels), {
          size: 8.8,
          color: MUTED_COLOR,
          gapAfter: 2,
        });
      }
      writer.gap(4);
    }
    return true;
  }

  if (key === 'education') {
    if (p.education.length === 0) return true;
    writer.drawSection(getLocalizedSectionTitle('education', locale));
    for (const edu of p.education) {
      const dates = formatLocalizedDateRange(edu.startDate, edu.endDate, false, locale);
      writer.drawTextLine(
        `${formatEducationHeading(edu, metaLabels)} - ${edu.institution}${edu.location ? `, ${edu.location}` : ''}${dates ? ` (${dates})` : ''}`,
        { size: 9.8, bold: true, gapAfter: 2 },
      );
      const honorsAndGpa = formatEducationHonorsGpa(edu, metaLabels, ' | ');
      if (honorsAndGpa) {
        writer.drawTextLine(honorsAndGpa, { size: 9.2, color: MUTED_COLOR, gapAfter: 2 });
      }
      if (edu.coursework.length > 0) {
        writer.drawTextLine(`${metaLabels.coursework}: ${edu.coursework.join(', ')}`, {
          size: 9,
          color: MUTED_COLOR,
          gapAfter: 3,
        });
      }
    }
    return true;
  }

  if (key === 'skills') {
    if (p.skills.length === 0) return true;
    writer.drawSection(getLocalizedSectionTitle('skills', locale));
    writer.drawTextLine(p.skills.map((s) => s.name).join(', '), { size: 9.5, gapAfter: 6 });
    return true;
  }

  if (key === 'projects') {
    if (p.projects.length === 0) return true;
    writer.drawSection(getLocalizedSectionTitle('projects', locale));
    for (const proj of p.projects) {
      const dates = formatLocalizedDateRange(proj.startDate, proj.endDate, false, locale);
      writer.drawTextLine(
        `${proj.name}${proj.role ? ` (${proj.role})` : ''}${proj.organization ? ` - ${proj.organization}` : ''}${dates ? ` (${dates})` : ''}`,
        { size: 10, bold: true, gapAfter: 1 },
      );
      if (proj.url) {
        writer.drawTextLine(proj.url, { size: 8.8, color: ACCENT_COLOR, gapAfter: 2 });
      }
      if (proj.summary) writer.drawTextLine(proj.summary, { size: 9.5, gapAfter: 2 });
      for (const h of proj.highlights) {
        writer.drawTextLine(`* ${h}`, { size: 9.4, gapAfter: 2 });
      }
      if (proj.technologies.length > 0) {
        writer.drawTextLine(formatTechnologiesLine(proj.technologies, metaLabels), {
          size: 8.8,
          color: MUTED_COLOR,
          gapAfter: 3,
        });
      }
    }
    return true;
  }

  return false;
}
