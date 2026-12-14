import type { PersonalDetails, SourceRef } from '@/types';
import { isLocationLine, makeId } from './helpers';

function extractPhoneFromText(headerText: string, fallbackText: string): string {
  const candidates = `${headerText}\n${fallbackText.slice(0, 800)}`;
  const phonePattern =
    /(?:\+\d{1,3}[\s.-]?(?:\(\d{1,4}\)[\s.-]?)?|\(\d{2,4}\)[\s.-]?)\d{2,4}[\s.-]?\d{2,4}(?:[\s.-]?\d{2,4}){0,2}|(?<!\d[./-])\b0?\d{2,3}[\s-]\d{3}[\s-]\d{2,4}(?:[\s-]\d{2})?\b(?![./-]\d)/g;

  for (const match of candidates.matchAll(phonePattern)) {
    const candidate = match[0].trim();
    // Reject date formats like 12.04.2021, 2021-04-12, 12/04/2021
    if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(candidate)) continue;
    if (/^\d{4}[./-]\d{1,2}[./-]\d{1,2}$/.test(candidate)) continue;
    const digits = candidate.replace(/\D/g, '');
    if (digits.length >= 8 && digits.length <= 15) {
      return candidate;
    }
  }
  return '';
}

function cleanAnnotationTags(text: string): string {
  return text
    .replace(/\s*\((?:LinkedIn|Personal|Portfolio|Mobile|Home|Work|Company|Blog)\)\s*/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function normalizeUrlValue(raw: string): string {
  const cleaned = raw.trim().replace(/[),.;]+$/, '');
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  return `https://${cleaned}`;
}

function labelForWebsiteUrl(url: string, idx: number): string {
  const lower = url.toLowerCase();
  if (lower.includes('behance.net')) return 'Behance';
  if (lower.includes('dribbble.com')) return 'Dribbble';
  if (lower.includes('medium.com')) return 'Medium';
  if (lower.includes('gitlab.com')) return 'GitLab';
  if (lower.includes('stackoverflow.com')) return 'Stack Overflow';
  if (lower.includes('portfolio')) return 'Portfolio';
  return idx === 0 ? 'Website' : `Link ${idx + 1}`;
}

export function extractContactAndPersonalDetails(
  headerLines: string[],
  fullText: string,
  baseRef: SourceRef,
): { personalDetails: PersonalDetails; headline: string } {
  const emailMatch = fullText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phone = extractPhoneFromText(headerLines.join('\n'), fullText);

  const linkedinMatch = fullText.match(
    /(?:https?:\/\/)?(?:[a-z]{2,3}\.|www\.)?linkedin\.com\/in\/[A-Za-z0-9._%-]+/i,
  );
  const githubMatch = fullText.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9._-]+/i,
  );

  const rawUrlMatches =
    fullText.match(
      /(?:https?:\/\/[^\s,|)]+|\bwww\.[A-Za-z0-9.-]+\.[a-z]{2,}[^\s,|)]*|\b(?:behance\.net|dribbble\.com|medium\.com|gitlab\.com|stackoverflow\.com)\/[^\s,|)]+)/gi,
    ) ?? [];
  const normalizedOtherUrls: string[] = [];
  const seenUrls = new Set<string>();
  for (const rawUrl of rawUrlMatches) {
    if (/linkedin\.com\/in|github\.com\//i.test(rawUrl)) continue;
    const normUrl = normalizeUrlValue(rawUrl);
    const dedupeKey = normUrl.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
    if (seenUrls.has(dedupeKey)) continue;
    seenUrls.add(dedupeKey);
    normalizedOtherUrls.push(normUrl);
  }

  let fullName = '';
  let headline = '';
  let location = '';

  const cleanHeader = headerLines
    .map((l) => cleanAnnotationTags(l))
    .filter((l) => l.length > 0 && !/^(contact|kontakt|coordonnées|curriculum vitae|resume|cv)$/i.test(l));

  for (const line of cleanHeader) {
    const hasContactToken =
      /@|https?:\/\/|www\.|linkedin\.com|github\.com|\+?\d[\d\s().-]{6,}/i.test(line);

    if (!location) {
      if (isLocationLine(line)) {
        location = line;
        continue;
      }
      const locCandidate = line
        .split(/[|•·]/)
        .map((p) => p.trim())
        .find((p) => isLocationLine(p) && !/^(remote|hybrid|on-?site)$/i.test(p));
      if (locCandidate) {
        location = locCandidate;
      }
    }

    if (
      !fullName &&
      !hasContactToken &&
      !/\d{4}/.test(line) &&
      line.length >= 3 &&
      line.length <= 64 &&
      line.split(/\s+/).length <= 5
    ) {
      const candidate = line.replace(/[|•].*$/, '').trim();
      if (!isLocationLine(candidate)) {
        fullName = candidate;
        continue;
      }
    }

    if (hasContactToken) {
      continue;
    }

    if (fullName && !location && line.length <= 140) {
      if (isLocationLine(line)) {
        location = line;
      } else if (!headline) {
        headline = line;
      } else if (headline.length < 180) {
        headline = `${headline} ${line}`.replace(/\s{2,}/g, ' ').trim();
      }
    }
  }

  const linkedinUrl = linkedinMatch
    ? normalizeUrlValue(
        linkedinMatch[0].replace(/^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com/i, 'www.linkedin.com'),
      )
    : '';
  const githubUrl = githubMatch ? normalizeUrlValue(githubMatch[0]) : '';

  return {
    personalDetails: {
      fullName,
      email: emailMatch ? emailMatch[0].trim() : '',
      phone,
      location,
      website: normalizedOtherUrls[0] ?? '',
      linkedinUrl,
      githubUrl,
      portfolioUrl: normalizedOtherUrls[1] ?? '',
      links: normalizedOtherUrls.slice(0, 4).map((url, idx) => ({
        id: makeId(`lnk${idx}`),
        label: labelForWebsiteUrl(url, idx),
        url,
      })),
      photoConfig: {
        assetId: null,
        dataUrl: null,
        alt: fullName ? `${fullName} portrait` : 'Profile portrait',
        cropZoom: 1,
        cropX: 0,
        cropY: 0,
      },
      sourceRefs: [baseRef],
    },
    headline,
  };
}
