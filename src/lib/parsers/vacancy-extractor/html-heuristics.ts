import type { ExtractedVacancy } from '@/types';
import { sanitizePlainText } from '@/lib/security';
import { decodeHtmlEntities } from './text-utils';

export function parseMetaTags(html: string): Map<string, string> {
  const metaMap = new Map<string, string>();
  const metaTagRegex = /<meta\b[^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = metaTagRegex.exec(html)) !== null) {
    const tag = match[0];
    const attrs = new Map<string, string>();
    const attrRegex = /([a-zA-Z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
    let attrMatch: RegExpExecArray | null;
    while ((attrMatch = attrRegex.exec(tag)) !== null) {
      const key = attrMatch[1]?.toLowerCase() ?? '';
      const val = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? '';
      if (key) attrs.set(key, decodeHtmlEntities(val).trim());
    }

    const metaKey = (attrs.get('property') || attrs.get('name') || '').toLowerCase();
    const content = attrs.get('content') || '';
    if (metaKey && content && !metaMap.has(metaKey)) {
      metaMap.set(metaKey, content);
    }
  }

  return metaMap;
}

export function extractSalaryHeuristic(text: string): string {
  const sample = text.slice(0, 25_000);

  const prefixRange =
    /(?:USD|EUR|GBP|CHF|CAD|AUD|\$|€|£)\s?\d{2,3}(?:[.,]\d{3})?(?:\s?[kK])?\s*(?:-|–|—|\bto\b)\s*(?:USD|EUR|GBP|CHF|CAD|AUD|\$|€|£)?\s?\d{2,3}(?:[.,]\d{3})?(?:\s?[kK])?(?:\s*(?:\/|\bper\b)\s*(?:year|yr|annum|month|mo|hour|hr))?/i;
  const m1 = sample.match(prefixRange);
  if (m1?.[0]) {
    return m1[0].replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  const suffixRange =
    /\b\d{2,3}(?:[.,]\d{3})?(?:\s?[kK])?\s*(?:-|–|—|\bto\b)\s*\d{2,3}(?:[.,]\d{3})?(?:\s?[kK])?\s*(?:€|\$|£|EUR|USD|GBP|CHF)\b/i;
  const m2 = sample.match(suffixRange);
  if (m2?.[0]) {
    return m2[0].replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  return '';
}

export function extractLocationHeuristic(text: string): string {
  const sample = text.slice(0, 15_000);

  const labeledMatch = sample.match(
    /(?:^|\n|\|)\s*(?:Location|Work\s+Location|Office|Ubicación|Standort|Locatie|Lieu)\s*[:\-]\s*([^\n|•·]{2,70})/i,
  );
  if (labeledMatch?.[1]) {
    const cleaned = labeledMatch[1].replace(/\s+/g, ' ').trim();
    if (cleaned.length >= 2 && cleaned.length <= 70) {
      return cleaned;
    }
  }

  if (/\b(?:100%\s*remote|fully\s*remote|remote\s*(?:only|friendly|first|position|role))\b/i.test(sample)) {
    return 'Remote';
  }
  if (/\bhybrid\b/i.test(sample) && /\b(?:remote|office|days?)\b/i.test(sample)) {
    return 'Hybrid';
  }
  return '';
}

export function buildSummaryAndNotes(descriptionText: string): { summary: string; notes: string } {
  const cleaned = sanitizePlainText(descriptionText, 8000)
    .replace(/\s+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!cleaned) return { summary: '', notes: '' };

  const collapsed = cleaned.replace(/\s+/g, ' ').trim();
  let summary = collapsed;
  if (summary.length > 360) {
    const sentenceEnd = summary.slice(0, 360).lastIndexOf('. ');
    summary =
      sentenceEnd > 140
        ? summary.slice(0, sentenceEnd + 1)
        : `${summary.slice(0, 357).trim()}...`;
  }

  const lines = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length >= 12);

  let notes = lines.slice(0, 8).join('\n');
  if (notes.length > 1000) {
    notes = `${notes.slice(0, 997).trim()}...`;
  }

  return { summary, notes };
}

const BLOCK_TITLE_PATTERNS = [
  'just a moment', 'access denied', 'attention required', 'security verification',
  'sign in', 'log in', 'join linkedin', 'captcha', 'robot or human',
  'pardon our interruption', '403 forbidden', 'enable javascript', 'cloudflare',
];

export function isLikelyBlockedHtml(html: string, extracted: ExtractedVacancy): boolean {
  const lowerHtml = html.slice(0, 20_000).toLowerCase();
  const hasJobPostingLd = /"@type"\s*:\s*(?:"jobposting"|\[[^\]]*"jobposting")/i.test(html);
  if (hasJobPostingLd && (extracted.roleTitle || extracted.companyName)) {
    return false;
  }

  const titleMatch = lowerHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const pageTitle = titleMatch?.[1]?.trim() ?? '';

  if (BLOCK_TITLE_PATTERNS.some((pattern) => pageTitle.includes(pattern))) {
    return true;
  }

  if (
    lowerHtml.includes('cf-browser-verification') ||
    lowerHtml.includes('challenge-platform') ||
    lowerHtml.includes('authwall')
  ) {
    return true;
  }

  return !extracted.roleTitle && !extracted.summary;
}
