import {
  formatLocalizedCvDate,
  formatLocalizedDateRange,
  getLocalizedSectionTitle,
} from '../localization';
import {
  formatInterestsSummary,
  formatLanguagesSummary,
  formatRecommendationAttribution,
  resolveCustomSection,
  type CvExportContext,
} from '../shared';
import type { PdfWriter } from './writer';

const ACCENT_COLOR: [number, number, number] = [0.11, 0.26, 0.2];

export function renderPdfExtraSection(
  key: string,
  ctx: CvExportContext,
  writer: PdfWriter,
): void {
  const { profile: p, locale, metaLabels, customById } = ctx;

  if (key === 'certifications' && p.certifications.length > 0) {
    writer.drawSection(getLocalizedSectionTitle('certifications', locale));
    for (const cert of p.certifications) {
      const issueLabel = cert.issueDate ? formatLocalizedCvDate(cert.issueDate, locale) : '';
      const expiryLabel = cert.expiryDate ? formatLocalizedCvDate(cert.expiryDate, locale) : '';
      const meta = [
        cert.issuer,
        issueLabel,
        expiryLabel ? `${metaLabels.expires} ${expiryLabel}` : '',
        cert.credentialId ? `ID: ${cert.credentialId}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      writer.drawTextLine(`${cert.name}${meta ? ` - ${meta}` : ''}`, { size: 9.5, gapAfter: 2 });
    }
  } else if (key === 'languages' && p.languages.length > 0) {
    writer.drawSection(getLocalizedSectionTitle('languages', locale));
    writer.drawTextLine(formatLanguagesSummary(p.languages, locale, ' | '), {
      size: 9.5,
      gapAfter: 4,
    });
  } else if (key === 'volunteer' && p.volunteer.length > 0) {
    writer.drawSection(getLocalizedSectionTitle('volunteer', locale));
    for (const vol of p.volunteer) {
      const dates = formatLocalizedDateRange(vol.startDate, vol.endDate, false, locale);
      writer.drawTextLine(
        `${vol.role} - ${vol.organization}${vol.cause ? ` (${vol.cause})` : ''}${dates ? ` [${dates}]` : ''}`,
        { size: 9.8, bold: true, gapAfter: 2 },
      );
      if (vol.summary) writer.drawTextLine(vol.summary, { size: 9.4, gapAfter: 2 });
      for (const h of vol.highlights) {
        writer.drawTextLine(`* ${h}`, { size: 9.3, gapAfter: 2 });
      }
      writer.gap(2);
    }
  } else if (key === 'recommendations' && p.recommendations.length > 0) {
    writer.drawSection(getLocalizedSectionTitle('recommendations', locale));
    for (const rec of p.recommendations) {
      writer.drawTextLine(`"${rec.quote}" - ${formatRecommendationAttribution(rec)}`, {
        size: 9.4,
        gapAfter: 4,
      });
    }
  } else if (key === 'additionalSections' && p.additionalSections.length > 0) {
    for (const sec of p.additionalSections) {
      writer.drawSection(sec.title);
      for (const item of sec.items) {
        const itemDate = item.date ? formatLocalizedCvDate(item.date, locale) : '';
        writer.drawTextLine(
          `${item.title}${item.subtitle ? ` - ${item.subtitle}` : ''}${itemDate ? ` (${itemDate})` : ''}`,
          { size: 9.7, bold: true, gapAfter: 1 },
        );
        if (item.description) writer.drawTextLine(item.description, { size: 9.3, gapAfter: 2 });
        if (item.url) {
          writer.drawTextLine(item.url, { size: 8.8, color: ACCENT_COLOR, gapAfter: 2 });
        }
      }
    }
  } else if (key === 'keyAchievements' && (p.keyAchievements?.length ?? 0) > 0) {
    writer.drawSection(getLocalizedSectionTitle('keyAchievements', locale));
    for (const ach of p.keyAchievements ?? []) {
      writer.drawTextLine(
        `* ${ach.title}${ach.metric ? ` - ${ach.metric}` : ''}${ach.description ? `: ${ach.description}` : ''}`,
        { size: 9.5, gapAfter: 2 },
      );
    }
  } else if (key === 'strengths' && (p.strengths?.length ?? 0) > 0) {
    writer.drawSection(getLocalizedSectionTitle('strengths', locale));
    for (const str of p.strengths ?? []) {
      writer.drawTextLine(`${str.title}${str.description ? ` - ${str.description}` : ''}`, {
        size: 9.5,
        gapAfter: 2,
      });
    }
  } else if (key === 'myTime' && (p.myTime?.length ?? 0) > 0) {
    writer.drawSection(getLocalizedSectionTitle('myTime', locale));
    for (const slice of p.myTime ?? []) {
      writer.drawTextLine(`${slice.label} — ${slice.percentage}%`, { size: 9.5, gapAfter: 2 });
    }
  } else if (key === 'lifePhilosophy' && p.lifePhilosophy?.quote?.trim()) {
    writer.drawSection(getLocalizedSectionTitle('lifePhilosophy', locale));
    writer.drawTextLine(
      `"${p.lifePhilosophy.quote.trim()}"${p.lifePhilosophy.author?.trim() ? ` - ${p.lifePhilosophy.author.trim()}` : ''}`,
      { size: 9.5, gapAfter: 4 },
    );
  } else if (key === 'interests' && (p.interests?.length ?? 0) > 0) {
    const interestText = formatInterestsSummary(p.interests);
    if (interestText) {
      writer.drawSection(getLocalizedSectionTitle('interests', locale));
      writer.drawTextLine(interestText, { size: 9.5, gapAfter: 4 });
    }
  } else {
    const custom = resolveCustomSection(customById, key);
    if (custom) {
      writer.drawSection(custom.title);
      for (const item of custom.items) {
        writer.drawTextLine(
          `${item.heading}${item.subheading ? ` - ${item.subheading}` : ''}${item.dateRange ? ` (${item.dateRange})` : ''}`,
          { size: 9.8, bold: true, gapAfter: 2 },
        );
        if (item.description) writer.drawTextLine(item.description, { size: 9.4, gapAfter: 2 });
        for (const bullet of item.bullets) {
          writer.drawTextLine(`* ${bullet}`, { size: 9.3, gapAfter: 2 });
        }
      }
    }
  }
}
