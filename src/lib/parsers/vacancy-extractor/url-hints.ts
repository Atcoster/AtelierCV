import type { ExtractedVacancy } from '@/types';
import { sanitizeSafeUrl } from '@/lib/security';
import { GENERIC_JOB_BOARDS, SKIP_PATH_SEGMENTS } from './constants';
import { humanizeSlug, isOpaqueIdSegment } from './text-utils';

const SUBDOMAIN_PREFIXES = new Set([
  'careers', 'jobs', 'job-boards', 'boards', 'apply', 'hire', 'work', 'talent',
  'recruiting', 'app', 'eu', 'us', 'global', 'join', 'www',
]);

const MULTI_TENANT_HOSTS = [
  'myworkdayjobs.com', 'bamboohr.com', 'recruitee.com', 'breezy.hr',
  'personio.de', 'personio.com', 'teamtailor.com', 'greenhouse.io',
  'lever.co', 'ashbyhq.com', 'workable.com', 'smartrecruiters.com',
];

const PATH_TENANT_HOSTS = [
  'boards.greenhouse.io', 'job-boards.greenhouse.io', 'job-boards.eu.greenhouse.io',
  'jobs.lever.co', 'jobs.ashbyhq.com', 'apply.workable.com',
  'jobs.smartrecruiters.com', 'careers.smartrecruiters.com',
];

function extractCompanyFromHostname(hostname: string): string {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  const parts = host.split('.').filter(Boolean);
  if (parts.length === 0) return '';

  for (const ats of MULTI_TENANT_HOSTS) {
    if (host.endsWith(`.${ats}`)) {
      const prefix = host.slice(0, host.length - ats.length - 1);
      const firstSub = prefix.split('.')[0] ?? '';
      if (firstSub && !SUBDOMAIN_PREFIXES.has(firstSub) && !/^wd\d+$/.test(firstSub)) {
        return humanizeSlug(firstSub);
      }
      return '';
    }
  }

  const filtered = [...parts];
  while (filtered.length > 2 && SUBDOMAIN_PREFIXES.has(filtered[0]!)) {
    filtered.shift();
  }
  const root = filtered.length >= 2 ? filtered[filtered.length - 2]! : filtered[0]!;
  const candidate =
    filtered.length >= 3 && (root === 'co' || root === 'com' || root === 'org' || root === 'net')
      ? filtered[filtered.length - 3]!
      : root;

  if (!candidate || GENERIC_JOB_BOARDS.has(candidate)) {
    return '';
  }
  return humanizeSlug(candidate);
}

export function extractVacancyHintsFromUrl(rawUrl: string): ExtractedVacancy {
  const safeUrl = sanitizeSafeUrl(rawUrl, ['https:', 'http:']) || rawUrl.trim();
  let companyName = '';
  let roleTitle = '';
  let location = '';

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const segments = parsed.pathname
      .split('/')
      .map((seg) => seg.trim())
      .filter(Boolean);

    // 1. LinkedIn job view URLs: /jobs/view/senior-frontend-engineer-at-stripe-1234567890
    if (host.endsWith('linkedin.com')) {
      const viewIdx = segments.findIndex((s) => s.toLowerCase() === 'view');
      const slug = viewIdx >= 0 ? segments[viewIdx + 1] : undefined;
      if (slug && !isOpaqueIdSegment(slug)) {
        const cleaned = slug.replace(/-\d{6,}$/, '');
        const atMatch = cleaned.match(/^(.+)-at-([a-z0-9-]+)$/i);
        if (atMatch?.[1] && atMatch[2]) {
          roleTitle = humanizeSlug(atMatch[1]);
          companyName = humanizeSlug(atMatch[2]);
        } else {
          roleTitle = humanizeSlug(cleaned);
        }
      }
    }

    // 2. Path-tenant ATS boards
    if (!companyName && PATH_TENANT_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
      const firstSeg = segments[0];
      if (firstSeg && !SKIP_PATH_SEGMENTS.has(firstSeg.toLowerCase()) && !isOpaqueIdSegment(firstSeg)) {
        companyName = humanizeSlug(firstSeg);
      }
      const remaining = segments.slice(1);
      for (let i = remaining.length - 1; i >= 0; i -= 1) {
        const seg = remaining[i]!;
        if (!SKIP_PATH_SEGMENTS.has(seg.toLowerCase()) && !isOpaqueIdSegment(seg)) {
          roleTitle = humanizeSlug(seg);
          break;
        }
      }
    }

    // 3. Workday pattern: /en-US/Careers/job/Zurich-Switzerland/Senior-Engineer_JR12345
    if (host.endsWith('.myworkdayjobs.com')) {
      companyName = companyName || extractCompanyFromHostname(host);
      const jobIdx = segments.findIndex((s) => s.toLowerCase() === 'job');
      if (jobIdx >= 0) {
        const maybeLoc = segments[jobIdx + 1];
        const maybeRole = segments[jobIdx + 2];
        if (maybeLoc && maybeRole) {
          if (!isOpaqueIdSegment(maybeLoc)) location = humanizeSlug(maybeLoc);
          if (!isOpaqueIdSegment(maybeRole)) roleTitle = humanizeSlug(maybeRole);
        } else if (maybeLoc && !isOpaqueIdSegment(maybeLoc)) {
          roleTitle = humanizeSlug(maybeLoc);
        }
      }
    }

    // 4. Generic company extraction from hostname
    if (!companyName) {
      companyName = extractCompanyFromHostname(host);
    }

    // 5. Generic role extraction from the most descriptive path segment
    if (!roleTitle) {
      const companyLower = companyName.toLowerCase();
      for (let i = segments.length - 1; i >= 0; i -= 1) {
        const seg = segments[i]!;
        const lower = seg.toLowerCase();
        if (SKIP_PATH_SEGMENTS.has(lower) || isOpaqueIdSegment(seg)) continue;
        const humanized = humanizeSlug(seg);
        if (!humanized || humanized.length < 3) continue;
        if (companyLower && humanized.toLowerCase() === companyLower) continue;
        roleTitle = humanized;
        break;
      }
    }
  } catch {
    // Keep empty hints if URL parsing fails
  }

  return {
    companyName: companyName.slice(0, 120),
    roleTitle: roleTitle.slice(0, 120),
    location: location.slice(0, 120),
    salaryRange: '',
    jobUrl: safeUrl,
    notes: '',
    summary: '',
  };
}
