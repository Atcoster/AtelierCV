import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import {
  formatLocalizedCvDate,
  formatLocalizedDateRange,
  getLocalizedSectionTitle,
} from '../localization';
import {
  formatEducationHeading,
  formatEducationHonorsGpa,
  formatInterestsSummary,
  formatLanguagesSummary,
  formatTechnologiesLine,
  resolveCustomSection,
  type CvExportContext,
} from '../shared';

function appendHeading(lines: string[], heading: string): void {
  lines.push(heading.toUpperCase());
  lines.push('-'.repeat(Math.min(48, heading.length + 6)));
}

export function appendTxtCvSection(key: string, ctx: CvExportContext, lines: string[]): void {
  const { profile: p, locale, metaLabels, customById } = ctx;

  if (key === 'summary' && p.summary.trim()) {
    appendHeading(lines, getLocalizedSectionTitle('summary', locale));
    lines.push(p.summary.trim(), '');
  } else if (key === 'workExperience' && p.workExperience.length > 0) {
    appendHeading(lines, getLocalizedSectionTitle('workExperience', locale));
    for (const exp of p.workExperience) {
      const dates = formatLocalizedDateRange(exp.startDate, exp.endDate, exp.isCurrent, locale);
      const locationLabel = formatLocationWithWorkMode(exp.location, exp.workMode, locale);
      lines.push(
        `${exp.role} | ${exp.company}${locationLabel ? ` | ${locationLabel}` : ''}${dates ? ` (${dates})` : ''}`,
      );
      if (exp.summary) lines.push(exp.summary);
      for (const h of exp.highlights) lines.push(`* ${h}`);
      if (exp.technologies.length > 0) lines.push(formatTechnologiesLine(exp.technologies, metaLabels));
      lines.push('');
    }
  } else if (key === 'education' && p.education.length > 0) {
    appendHeading(lines, getLocalizedSectionTitle('education', locale));
    for (const edu of p.education) {
      const dates = formatLocalizedDateRange(edu.startDate, edu.endDate, false, locale);
      lines.push(
        `${formatEducationHeading(edu, metaLabels)} | ${edu.institution}${dates ? ` (${dates})` : ''}`,
      );
      const honorsAndGpa = formatEducationHonorsGpa(edu, metaLabels, ' | ');
      if (honorsAndGpa) lines.push(honorsAndGpa);
      if (edu.coursework.length > 0) lines.push(`${metaLabels.coursework}: ${edu.coursework.join(', ')}`);
    }
    lines.push('');
  } else if (key === 'skills' && p.skills.length > 0) {
    appendHeading(lines, getLocalizedSectionTitle('skills', locale));
    lines.push(p.skills.map((s) => s.name).join(', '), '');
  } else if (key === 'projects' && p.projects.length > 0) {
    appendHeading(lines, getLocalizedSectionTitle('projects', locale));
    for (const proj of p.projects) {
      const projDates = formatLocalizedDateRange(proj.startDate, proj.endDate, false, locale);
      lines.push(
        `${proj.name}${proj.role ? ` — ${proj.role}` : ''}${projDates ? ` (${projDates})` : ''}${proj.url ? ` (${proj.url})` : ''}`,
      );
      if (proj.summary) lines.push(proj.summary);
      for (const h of proj.highlights) lines.push(`* ${h}`);
      if (proj.technologies.length > 0) {
        lines.push(formatTechnologiesLine(proj.technologies, metaLabels));
      }
    }
    lines.push('');
  } else if (key === 'certifications' && p.certifications.length > 0) {
    appendHeading(lines, getLocalizedSectionTitle('certifications', locale));
    for (const cert of p.certifications) {
      const issueLabel = cert.issueDate ? formatLocalizedCvDate(cert.issueDate, locale) : '';
      lines.push(
        `${cert.name}${cert.issuer ? ` — ${cert.issuer}` : ''}${issueLabel ? ` (${issueLabel})` : ''}`,
      );
    }
    lines.push('');
  } else if (key === 'languages' && p.languages.length > 0) {
    appendHeading(lines, getLocalizedSectionTitle('languages', locale));
    lines.push(formatLanguagesSummary(p.languages, locale, ' | '), '');
  } else if (key === 'volunteer' && p.volunteer.length > 0) {
    appendHeading(lines, getLocalizedSectionTitle('volunteer', locale));
    for (const v of p.volunteer) {
      const volDates = formatLocalizedDateRange(v.startDate, v.endDate, false, locale);
      lines.push(`${v.role} | ${v.organization}${volDates ? ` (${volDates})` : ''}`);
      if (v.summary) lines.push(v.summary);
      for (const h of v.highlights) lines.push(`* ${h}`);
    }
    lines.push('');
  } else if (key === 'recommendations' && p.recommendations.length > 0) {
    appendHeading(lines, getLocalizedSectionTitle('recommendations', locale));
    for (const rec of p.recommendations) {
      lines.push(
        `"${rec.quote}" — ${rec.authorName}${rec.authorTitle ? `, ${rec.authorTitle}` : ''}`,
      );
    }
    lines.push('');
  } else if (key === 'additionalSections' && p.additionalSections.length > 0) {
    for (const sec of p.additionalSections) {
      appendHeading(lines, sec.title);
      for (const item of sec.items) {
        const itemDate = item.date ? formatLocalizedCvDate(item.date, locale) : '';
        lines.push(
          `${item.title}${item.subtitle ? ` — ${item.subtitle}` : ''}${itemDate ? ` (${itemDate})` : ''}`,
        );
        if (item.description) lines.push(item.description);
      }
      lines.push('');
    }
  } else if (key === 'keyAchievements' && (p.keyAchievements?.length ?? 0) > 0) {
    appendHeading(lines, getLocalizedSectionTitle('keyAchievements', locale));
    for (const ach of p.keyAchievements ?? []) {
      lines.push(
        `* ${ach.title}${ach.metric ? ` — ${ach.metric}` : ''}${ach.description ? `: ${ach.description}` : ''}`,
      );
    }
    lines.push('');
  } else if (key === 'strengths' && (p.strengths?.length ?? 0) > 0) {
    appendHeading(lines, getLocalizedSectionTitle('strengths', locale));
    for (const str of p.strengths ?? []) {
      lines.push(`${str.title}${str.description ? ` — ${str.description}` : ''}`);
    }
    lines.push('');
  } else if (key === 'myTime' && (p.myTime?.length ?? 0) > 0) {
    appendHeading(lines, getLocalizedSectionTitle('myTime', locale));
    for (const slice of p.myTime ?? []) {
      lines.push(`${slice.label} — ${slice.percentage}%`);
    }
    lines.push('');
  } else if (key === 'lifePhilosophy' && p.lifePhilosophy?.quote?.trim()) {
    appendHeading(lines, getLocalizedSectionTitle('lifePhilosophy', locale));
    lines.push(
      `"${p.lifePhilosophy.quote.trim()}"${p.lifePhilosophy.author?.trim() ? ` — ${p.lifePhilosophy.author.trim()}` : ''}`,
      '',
    );
  } else if (key === 'interests' && (p.interests?.length ?? 0) > 0) {
    const interestText = formatInterestsSummary(p.interests);
    if (interestText) {
      appendHeading(lines, getLocalizedSectionTitle('interests', locale));
      lines.push(interestText, '');
    }
  } else {
    const custom = resolveCustomSection(customById, key);
    if (custom) {
      appendHeading(lines, custom.title);
      for (const item of custom.items) {
        lines.push(
          `${item.heading}${item.subheading ? ` | ${item.subheading}` : ''}${item.dateRange ? ` (${item.dateRange})` : ''}`,
        );
        if (item.description) lines.push(item.description);
        for (const b of item.bullets) lines.push(`* ${b}`);
      }
      lines.push('');
    }
  }
}
