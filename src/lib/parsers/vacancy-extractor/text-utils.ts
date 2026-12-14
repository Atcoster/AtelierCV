import {
  ACRONYM_MAP,
  BOILERPLATE_TITLE_SUFFIXES,
  GENERIC_JOB_BOARDS,
  LOWERCASE_WORDS,
} from './constants';

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&bull;|&middot;/gi, '·')
    .replace(/&euro;/gi, '€')
    .replace(/&pound;/gi, '£')
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    });
}

export function humanizeSlug(slug: string): string {
  let cleaned = slug;
  try {
    cleaned = decodeURIComponent(slug);
  } catch {
    cleaned = slug;
  }

  cleaned = cleaned
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_-]+(?:jr|req|id|job)?[0-9]{4,}$/i, '')
    .replace(/^[0-9]{4,}[_-]+/, '')
    .replace(/[+_]+/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const words = cleaned.split(' ').filter(Boolean);
  return words
    .map((word, idx) => {
      const lower = word.toLowerCase();
      const acronym = ACRONYM_MAP[lower];
      if (acronym) return acronym;
      if (idx > 0 && LOWERCASE_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ')
    .slice(0, 120);
}

export function isOpaqueIdSegment(segment: string): boolean {
  const s = segment.trim();
  if (!s) return true;
  if (/^\d+$/.test(s)) return true;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return true;
  if (/^[a-z0-9]{20,}$/i.test(s) && !s.includes('-') && !s.includes('_')) return true;
  if (/^[A-Z0-9]{6,14}$/.test(s) && /\d/.test(s)) return true;
  return false;
}

export function cleanCompanyCandidate(raw: string): string {
  let cleaned = decodeHtmlEntities(raw).trim();
  for (const suffix of BOILERPLATE_TITLE_SUFFIXES) {
    const re = new RegExp(`\\s*(?:[-–—|·:]\\s*)?\\b${suffix}\\b\\s*$`, 'i');
    cleaned = cleaned.replace(re, '').trim();
  }
  return cleaned.slice(0, 120);
}

export function splitTitleIntoRoleAndCompany(
  rawTitle: string,
  knownCompany: string,
): { roleTitle: string; companyName: string } {
  const title = decodeHtmlEntities(rawTitle).replace(/\s+/g, ' ').trim();
  if (!title) return { roleTitle: '', companyName: knownCompany };

  const atMatch = title.match(/^(.{3,90}?)\s+\bat\b\s+(.{2,60})$/i);
  if (atMatch?.[1] && atMatch[2]) {
    const comp = cleanCompanyCandidate(atMatch[2]);
    if (comp && !GENERIC_JOB_BOARDS.has(comp.toLowerCase())) {
      return {
        roleTitle: atMatch[1].trim().slice(0, 120),
        companyName: knownCompany || comp,
      };
    }
  }

  const parts = title
    .split(/\s*(?:\||—|–|·|\s-\s)\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p) => !BOILERPLATE_TITLE_SUFFIXES.includes(p.toLowerCase()));

  if (parts.length === 0) return { roleTitle: '', companyName: knownCompany };
  if (parts.length === 1) {
    return { roleTitle: parts[0]!.slice(0, 120), companyName: knownCompany };
  }

  const first = parts[0]!;
  const second = parts[1]!;

  if (knownCompany) {
    const knownLower = knownCompany.toLowerCase();
    if (first.toLowerCase().includes(knownLower)) {
      return { roleTitle: second.slice(0, 120), companyName: knownCompany };
    }
    return { roleTitle: first.slice(0, 120), companyName: knownCompany };
  }

  const cleanSecond = cleanCompanyCandidate(second);
  if (cleanSecond && !GENERIC_JOB_BOARDS.has(cleanSecond.toLowerCase())) {
    return { roleTitle: first.slice(0, 120), companyName: cleanSecond };
  }

  return { roleTitle: first.slice(0, 120), companyName: '' };
}
