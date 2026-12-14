import { formatLocationWithWorkMode } from '@/lib/i18n/cv-labels';
import {
  formatLocalizedCvDate,
  formatLocalizedDateRange,
  getLocalizedSectionTitle,
} from './localization';
import {
  formatEducationHeading,
  formatEducationHonorsGpa,
  formatInterestsSummary,
  formatLanguagesSummary,
  formatRecommendationAttribution,
  formatTechnologiesLine,
  resolveCustomSection,
  type CvExportContext,
} from './shared';

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeExternalHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function sectionWrap(heading: string, bodyHtml: string): string {
  if (!bodyHtml.trim()) return '';
  return `<section class="section"><h2>${escapeHtml(heading)}</h2>${bodyHtml}</section>`;
}

export function renderHtmlCvSection(key: string, ctx: CvExportContext): string {
  const { profile: p, locale, metaLabels, customById } = ctx;

  if (key === 'summary' && p.summary.trim()) {
    return sectionWrap(
      getLocalizedSectionTitle('summary', locale),
      `<p class="summary">${escapeHtml(p.summary.trim())}</p>`,
    );
  }

  if (key === 'workExperience' && p.workExperience.length > 0) {
    const items = p.workExperience
      .map((exp) => {
        const dates = formatLocalizedDateRange(exp.startDate, exp.endDate, exp.isCurrent, locale);
        const loc = formatLocationWithWorkMode(exp.location, exp.workMode, locale);
        const meta = [exp.company, loc, dates].filter(Boolean).map(escapeHtml).join(' · ');
        const bullets = exp.highlights.length
          ? `<ul>${exp.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
          : '';
        const tech = exp.technologies.length
          ? `<p class="muted">${escapeHtml(formatTechnologiesLine(exp.technologies, metaLabels))}</p>`
          : '';
        return `<article class="item"><div class="item-head"><strong>${escapeHtml(exp.role)}</strong><span>${meta}</span></div>${exp.summary ? `<p>${escapeHtml(exp.summary)}</p>` : ''}${bullets}${tech}</article>`;
      })
      .join('');
    return sectionWrap(getLocalizedSectionTitle('workExperience', locale), items);
  }

  if (key === 'education' && p.education.length > 0) {
    const items = p.education
      .map((edu) => {
        const dates = formatLocalizedDateRange(edu.startDate, edu.endDate, false, locale);
        const meta = [edu.institution, dates].filter(Boolean).map(escapeHtml).join(' · ');
        const honors = formatEducationHonorsGpa(edu, metaLabels, ' · ');
        return `<article class="item"><div class="item-head"><strong>${escapeHtml(formatEducationHeading(edu, metaLabels))}</strong><span>${meta}</span></div>${honors ? `<p class="muted">${escapeHtml(honors)}</p>` : ''}</article>`;
      })
      .join('');
    return sectionWrap(getLocalizedSectionTitle('education', locale), items);
  }

  if (key === 'skills' && p.skills.length > 0) {
    const tags = p.skills
      .map((s) => `<span class="tag">${escapeHtml(s.name)}</span>`)
      .join('');
    return sectionWrap(getLocalizedSectionTitle('skills', locale), `<div class="tags">${tags}</div>`);
  }

  if (key === 'projects' && p.projects.length > 0) {
    const items = p.projects
      .map((proj) => {
        const dates = formatLocalizedDateRange(proj.startDate, proj.endDate, false, locale);
        const safeUrl = proj.url ? sanitizeExternalHref(proj.url) : null;
        const linkHtml = safeUrl
          ? ` <a href="${escapeHtml(safeUrl)}" rel="noopener noreferrer">${escapeHtml(proj.url)}</a>`
          : '';
        const bullets = proj.highlights.length
          ? `<ul>${proj.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
          : '';
        return `<article class="item"><div class="item-head"><strong>${escapeHtml(proj.name)}${proj.role ? ` — ${escapeHtml(proj.role)}` : ''}</strong><span>${escapeHtml(dates)}${linkHtml}</span></div>${proj.summary ? `<p>${escapeHtml(proj.summary)}</p>` : ''}${bullets}</article>`;
      })
      .join('');
    return sectionWrap(getLocalizedSectionTitle('projects', locale), items);
  }

  if (key === 'certifications' && p.certifications.length > 0) {
    const items = p.certifications
      .map((c) => {
        const issue = c.issueDate ? formatLocalizedCvDate(c.issueDate, locale) : '';
        return `<li><strong>${escapeHtml(c.name)}</strong>${c.issuer ? ` — ${escapeHtml(c.issuer)}` : ''}${issue ? ` (${escapeHtml(issue)})` : ''}</li>`;
      })
      .join('');
    return sectionWrap(getLocalizedSectionTitle('certifications', locale), `<ul>${items}</ul>`);
  }

  if (key === 'languages' && p.languages.length > 0) {
    return sectionWrap(
      getLocalizedSectionTitle('languages', locale),
      `<p>${escapeHtml(formatLanguagesSummary(p.languages, locale, ' · '))}</p>`,
    );
  }

  if (key === 'recommendations' && p.recommendations.length > 0) {
    const items = p.recommendations
      .map(
        (rec) =>
          `<blockquote>“${escapeHtml(rec.quote)}”<footer>— ${escapeHtml(formatRecommendationAttribution(rec))}</footer></blockquote>`,
      )
      .join('');
    return sectionWrap(getLocalizedSectionTitle('recommendations', locale), items);
  }

  if (key === 'interests' && (p.interests?.length ?? 0) > 0) {
    const summary = formatInterestsSummary(p.interests);
    if (summary) {
      return sectionWrap(getLocalizedSectionTitle('interests', locale), `<p>${escapeHtml(summary)}</p>`);
    }
  }

  if (key === 'keyAchievements' && (p.keyAchievements?.length ?? 0) > 0) {
    const items = (p.keyAchievements ?? [])
      .map(
        (ach) =>
          `<li><strong>${escapeHtml(ach.title)}</strong>${ach.metric ? ` (${escapeHtml(ach.metric)})` : ''}${ach.description ? `: ${escapeHtml(ach.description)}` : ''}</li>`,
      )
      .join('');
    return sectionWrap(getLocalizedSectionTitle('keyAchievements', locale), `<ul>${items}</ul>`);
  }

  if (key === 'strengths' && (p.strengths?.length ?? 0) > 0) {
    const items = (p.strengths ?? [])
      .map((s) => `<li><strong>${escapeHtml(s.title)}</strong>${s.description ? ` — ${escapeHtml(s.description)}` : ''}</li>`)
      .join('');
    return sectionWrap(getLocalizedSectionTitle('strengths', locale), `<ul>${items}</ul>`);
  }

  if (key === 'lifePhilosophy' && p.lifePhilosophy?.quote?.trim()) {
    return sectionWrap(
      getLocalizedSectionTitle('lifePhilosophy', locale),
      `<blockquote>“${escapeHtml(p.lifePhilosophy.quote.trim())}”${p.lifePhilosophy.author?.trim() ? `<footer>— ${escapeHtml(p.lifePhilosophy.author.trim())}</footer>` : ''}</blockquote>`,
    );
  }

  const custom = resolveCustomSection(customById, key);
  if (custom && custom.items.length > 0) {
    const items = custom.items
      .map((item) => {
        const bullets = item.bullets.length
          ? `<ul>${item.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
          : '';
        return `<article class="item"><div class="item-head"><strong>${escapeHtml(item.heading)}</strong><span>${escapeHtml([item.subheading, item.dateRange].filter(Boolean).join(' · '))}</span></div>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ''}${bullets}</article>`;
      })
      .join('');
    return sectionWrap(custom.title, items);
  }

  return '';
}
