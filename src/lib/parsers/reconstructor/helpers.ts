import { formatCompactDateValue } from '@/lib/i18n/date-parse';
import { isSmartLocationLine } from '../linkedin-intelligence';
import type { SourceRef, SourceType } from '@/types';
import {
  COMPANY_HINT_REGEX,
  DATE_RANGE_REGEX,
  EMPLOYMENT_TYPE_REGEX,
  PRESENT_ONLY_REGEX,
  ROLE_TITLE_HINT_REGEX,
} from './patterns';

export function makeId(prefix: string): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  const suffix = uuid
    ? uuid.slice(0, 8)
    : `${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 6)}`;
  return `${prefix}-${suffix}`;
}

export function makeSourceRef(
  sourceType: SourceType,
  fileName: string | undefined,
  sectionHint: string,
  snippet?: string,
  confidence = 0.85,
): SourceRef {
  return {
    id: makeId('src'),
    sourceType,
    fileName,
    sectionHint,
    extractedAt: new Date().toISOString(),
    confidence,
    snippet: snippet ? snippet.slice(0, 180) : undefined,
  };
}

export function isBulletLine(line: string): boolean {
  return /^\s*(?:[-•●▪◦*]|\d+[.)])\s+/.test(line);
}

export function stripBulletPrefix(line: string): string {
  return line.replace(/^\s*(?:[-•●▪◦*]|\d+[.)])\s+/, '').trim();
}

export function stripDateFragment(text: string, dateFragment: string): string {
  return text
    .replace(dateFragment, '')
    .replace(/\(\s*\d+\s+(?:yrs?|years?|mos?|months?|Jahre?|Monate?|ans?|mois)[^)]*\)/gi, '')
    .replace(
      /(?:·|\|)?\s*\b\d+\s+(?:yrs?|years?|mos?|months?)(?:\s+\d+\s+(?:mos?|months?))?\b/gi,
      '',
    )
    .replace(/\(\s*\)|\[\s*\]/g, '')
    .replace(/^[\s,|·–—-]+|[\s,|·–—-]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function parseDateRange(text: string): {
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  remainder: string;
} {
  const match = text.match(DATE_RANGE_REGEX);
  if (!match) {
    return { startDate: '', endDate: '', isCurrent: false, remainder: text.trim() };
  }
  const startDate = formatCompactDateValue((match[1] ?? '').trim());
  const rawEnd = (match[2] ?? '').trim();
  const isCurrent = PRESENT_ONLY_REGEX.test(rawEnd);
  const endDate = isCurrent ? 'Present' : formatCompactDateValue(rawEnd);
  const remainder = stripDateFragment(text, match[0]);
  return { startDate, endDate, isCurrent, remainder };
}

export function isLocationLine(line: string): boolean {
  return isSmartLocationLine(line, ROLE_TITLE_HINT_REGEX, COMPANY_HINT_REGEX);
}

export function parseEmploymentType(text: string): {
  cleaned: string;
  employmentType: string;
} {
  const match = text.match(EMPLOYMENT_TYPE_REGEX);
  if (!match) {
    return { cleaned: text.trim(), employmentType: '' };
  }
  const cleaned = text
    .replace(match[0], '')
    .replace(/\(\s*\)|\[\s*\]/g, '')
    .replace(/^[\s,|·–—-]+|[\s,|·–—-]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return { cleaned, employmentType: match[1] ?? match[0] };
}

export function peekNonEmptyLine(lines: string[], startIndex: number, offset: number): string {
  let seen = 0;
  for (let idx = startIndex + 1; idx < lines.length; idx += 1) {
    const val = lines[idx]?.trim() ?? '';
    if (!val) continue;
    seen += 1;
    if (seen === offset) return val;
  }
  return '';
}
