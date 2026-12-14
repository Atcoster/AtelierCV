import type { ExtractedVacancy } from '@/types';
import { sanitizePlainText, sanitizeSafeUrl } from '@/lib/security';
import { GENERIC_JOB_BOARDS } from './constants';
import {
  buildSummaryAndNotes,
  extractLocationHeuristic,
  extractSalaryHeuristic,
  isLikelyBlockedHtml,
  parseMetaTags,
} from './html-heuristics';
import {
  collectJobPostingNodes,
  extractStringField,
  parseJsonLdLocation,
  parseJsonLdSalary,
} from './json-ld';
import {
  cleanCompanyCandidate,
  decodeHtmlEntities,
  splitTitleIntoRoleAndCompany,
} from './text-utils';
import { extractVacancyHintsFromUrl } from './url-hints';

export { extractVacancyHintsFromUrl, isLikelyBlockedHtml };

export function extractVacancyFromHtml(html: string, rawUrl: string): ExtractedVacancy {
  const safeUrl = sanitizeSafeUrl(rawUrl, ['https:', 'http:']) || rawUrl.trim();
  const urlHints = extractVacancyHintsFromUrl(safeUrl);

  let companyName = '';
  let roleTitle = '';
  let location = '';
  let salaryRange = '';
  let descriptionRaw = '';

  // 1. JSON-LD JobPosting extraction
  const jsonLdRegex =
    /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch: RegExpExecArray | null;
  const jobNodes: Array<Record<string, unknown>> = [];

  while ((ldMatch = jsonLdRegex.exec(html)) !== null) {
    const rawJson = (ldMatch[1] ?? '').trim().replace(/^<!--/, '').replace(/-->$/, '').trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      collectJobPostingNodes(parsed, jobNodes);
    } catch {
      // Ignore malformed JSON-LD script blocks
    }
  }

  const primaryJob = jobNodes[0];
  if (primaryJob) {
    roleTitle = extractStringField(primaryJob.title) || extractStringField(primaryJob.name);
    companyName = extractStringField(primaryJob.hiringOrganization);
    location = parseJsonLdLocation(primaryJob);
    salaryRange =
      parseJsonLdSalary(primaryJob.baseSalary) || parseJsonLdSalary(primaryJob.estimatedSalary);
    if (typeof primaryJob.description === 'string') {
      descriptionRaw = decodeHtmlEntities(primaryJob.description);
    }
  }

  // 2. OpenGraph / Meta tags / <title> / <h1>
  const meta = parseMetaTags(html);
  const ogSiteName = cleanCompanyCandidate(meta.get('og:site_name') || '');
  if (!companyName && ogSiteName && !GENERIC_JOB_BOARDS.has(ogSiteName.toLowerCase())) {
    companyName = ogSiteName;
  }

  const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleTagMatch?.[1]
    ? decodeHtmlEntities(titleTagMatch[1]).replace(/\s+/g, ' ').trim()
    : '';
  const ogTitle = meta.get('og:title') || meta.get('twitter:title') || '';
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1Text = h1Match?.[1] ? sanitizePlainText(decodeHtmlEntities(h1Match[1]), 140) : '';

  if (!roleTitle || !companyName) {
    const titleSource = ogTitle || pageTitle;
    if (titleSource) {
      const split = splitTitleIntoRoleAndCompany(titleSource, companyName);
      if (!roleTitle && split.roleTitle) roleTitle = split.roleTitle;
      if (!companyName && split.companyName) companyName = split.companyName;
    }
  }

  if (!roleTitle && h1Text && h1Text.length >= 3 && h1Text.length <= 120) {
    roleTitle = h1Text;
  }

  const metaDescription =
    meta.get('og:description') || meta.get('description') || meta.get('twitter:description') || '';
  if (!descriptionRaw && metaDescription) {
    descriptionRaw = metaDescription;
  }

  // 3. Body text heuristics for salary, location, and fallback summary
  const bodyText = sanitizePlainText(decodeHtmlEntities(html), 30_000);
  if (!salaryRange) {
    salaryRange = extractSalaryHeuristic(
      descriptionRaw ? `${descriptionRaw}\n${bodyText}` : bodyText,
    );
  }
  if (!location) {
    location = extractLocationHeuristic(
      descriptionRaw ? `${descriptionRaw}\n${bodyText}` : bodyText,
    );
  }

  // 4. Fallback to URL hints for missing fields
  if (!companyName) companyName = urlHints.companyName;
  if (!roleTitle) roleTitle = urlHints.roleTitle;
  if (!location) location = urlHints.location;

  const { summary, notes } = buildSummaryAndNotes(descriptionRaw || metaDescription);

  return {
    companyName: companyName.trim().slice(0, 120),
    roleTitle: roleTitle.trim().slice(0, 120),
    location: location.trim().slice(0, 120),
    salaryRange: salaryRange.trim().slice(0, 80),
    jobUrl: safeUrl,
    notes,
    summary,
  };
}
