import { formatCompactDateValue } from '@/lib/i18n/date-parse';
import type { CareerProfile, SourceRef } from '@/types';
import { extractWorkMode } from '../lossless-capture';
import { makeLinkedInId } from './text-utils';
import type { LinkedInCsvRow } from './types';

export function parseLinkedInWebsitesField(rawWebsites: string | undefined): {
  website: string;
  githubUrl: string;
  portfolioUrl: string;
  links: Array<{ id: string; label: string; url: string }>;
} {
  if (!rawWebsites?.trim()) {
    return { website: '', githubUrl: '', portfolioUrl: '', links: [] };
  }
  const tokens = rawWebsites
    .replace(/^\[|\]$/g, '')
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  let website = '';
  let githubUrl = '';
  let portfolioUrl = '';
  const links: Array<{ id: string; label: string; url: string }> = [];

  for (const token of tokens) {
    const bracketMatch = token.match(/^([A-Z_]+)\s*:\s*(https?:\/\/.+)$/i);
    const labelRaw = bracketMatch?.[1] ?? '';
    const url = (bracketMatch?.[2] ?? token).trim();
    if (!/^https?:\/\//i.test(url)) continue;

    if (/github\.com/i.test(url) && !githubUrl) {
      githubUrl = url;
      continue;
    }
    const label = labelRaw
      ? labelRaw.charAt(0).toUpperCase() + labelRaw.slice(1).toLowerCase()
      : 'Website';
    if (!website) website = url;
    else if (!portfolioUrl || /portfolio/i.test(labelRaw)) portfolioUrl = url;
    links.push({ id: makeLinkedInId('lnk'), label, url });
  }

  return { website, githubUrl, portfolioUrl, links };
}

export function mapZipLanguageProficiency(raw: string | undefined):
  | 'Native'
  | 'Bilingual'
  | 'Full Professional'
  | 'Professional Working'
  | 'Limited Working'
  | 'Elementary' {
  const val = (raw ?? '').toUpperCase();
  if (val.includes('NATIVE')) return 'Native';
  if (val.includes('BILINGUAL')) return 'Bilingual';
  if (val.includes('FULL_PROFESSIONAL') || val.includes('FLUENT')) return 'Full Professional';
  if (val.includes('PROFESSIONAL_WORKING')) return 'Professional Working';
  if (val.includes('LIMITED')) return 'Limited Working';
  if (val.includes('ELEMENTARY')) return 'Elementary';
  return 'Full Professional';
}

export function extractZipMetrics(text: string): string[] {
  const matches = text.match(/(?:\$[\d,.]+[KMB]?|\d+(?:\.\d+)?%|\d+[xX]\b|\d{1,3}(?:,\d{3})+\+?)/g);
  return matches ? Array.from(new Set(matches)) : [];
}

export function buildAdditionalSections(
  honorRows: LinkedInCsvRow[],
  publicationRows: LinkedInCsvRow[],
  sourceRef: SourceRef,
): CareerProfile['additionalSections'] {
  const additionalSections: CareerProfile['additionalSections'] = [];
  if (honorRows.length > 0) {
    additionalSections.push({
      id: makeLinkedInId('add'),
      sectionType: 'awards' as const,
      title: 'Honors & Awards',
      items: honorRows
        .filter((r) => Boolean(r['title']))
        .map((r) => ({
          id: makeLinkedInId('add-item'),
          title: r['title']!,
          subtitle: r['description'] || '',
          date: r['issued on'] || '',
          description: '',
          url: '',
        })),
      sourceRefs: [sourceRef],
    });
  }
  if (publicationRows.length > 0) {
    additionalSections.push({
      id: makeLinkedInId('add'),
      sectionType: 'publications' as const,
      title: 'Publications',
      items: publicationRows
        .filter((r) => Boolean(r['name']))
        .map((r) => ({
          id: makeLinkedInId('add-item'),
          title: r['name']!,
          subtitle: r['publisher'] || '',
          date: r['published on'] || '',
          description: r['description'] || '',
          url: r['url'] || '',
        })),
      sourceRefs: [sourceRef],
    });
  }
  return additionalSections;
}

export function buildWorkExperienceRows(
  positionRows: LinkedInCsvRow[],
  sourceRef: SourceRef,
): CareerProfile['workExperience'] {
  return positionRows.map((r) => {
    const desc = r['description'] || '';
    const locMode = extractWorkMode(r['location'] || '');
    const titleMode = extractWorkMode(r['title'] || '');
    const companyMode = extractWorkMode(r['company name'] || '');
    const descMode = extractWorkMode(desc);
    const roleCleaned = titleMode.cleaned || r['title'] || 'Role';
    const companyCleaned = companyMode.cleaned || r['company name'] || 'Unknown Company';
    return {
      id: makeLinkedInId('exp'),
      company: companyCleaned,
      role: roleCleaned,
      location: locMode.cleaned,
      workMode:
        locMode.workMode ||
        titleMode.workMode ||
        companyMode.workMode ||
        descMode.workMode ||
        '',
      employmentType: 'Full-time',
      startDate: formatCompactDateValue(r['started on'] || ''),
      endDate: formatCompactDateValue(r['finished on'] || '') || (r['started on'] ? 'Present' : ''),
      isCurrent: !r['finished on'],
      summary: desc,
      highlights: desc
        ? desc
            .split(/\n|•/)
            .map((s) => s.replace(/^\s*[-•●▪◦*]\s+/, '').trim())
            .filter((s) => s.length > 0)
        : [],
      technologies: [],
      metrics: extractZipMetrics(desc),
      sourceRefs: [sourceRef],
    };
  });
}
