import { isBulletLine } from './helpers';
import { DATE_RANGE_REGEX, PROFICIENCY_ONLY_REGEX, type SectionBucket } from './patterns';

function looksLikePersonName(line: string): boolean {
  const trimmed = line.replace(/\s*\([^)]*\)\s*$/g, '').replace(/[|•].*$/, '').trim();
  if (!trimmed || trimmed.length < 3 || trimmed.length > 64) return false;
  if (/@|https?:\/\/|www\.|linkedin\.com|github\.com|\d/i.test(trimmed)) return false;
  if (/^(contact|kontakt|coordonnées|curriculum vitae|resume|cv|page \d+|top skills)$/i.test(trimmed)) {
    return false;
  }
  const words = trimmed.split(/\s+/);
  if (words.length < 1 || words.length > 5) return false;
  if (words.length === 1 && trimmed.length < 5) return false;
  return words.every((w) => /^[\p{Lu}][\p{L}'’.-]*$/u.test(w));
}

export function rescueLinkedInSidebarHeader(
  buckets: Record<SectionBucket, string[]>,
  bucketBeforeMain: SectionBucket | null,
): void {
  const headerHasName = buckets.header.some((l) => looksLikePersonName(l));
  if (headerHasName || !bucketBeforeMain) return;
  const sidebarBuckets: SectionBucket[] = [
    'skills',
    'languages',
    'certifications',
    'awards',
    'publications',
  ];
  if (!sidebarBuckets.includes(bucketBeforeMain)) return;

  const sourceList = buckets[bucketBeforeMain];
  // Collect indices of up to 7 trailing non-empty lines that belong to the right-column masthead
  const trailingIndices: number[] = [];
  for (let idx = sourceList.length - 1; idx >= 0 && trailingIndices.length < 7; idx -= 1) {
    const val = sourceList[idx]?.trim() ?? '';
    if (!val) continue;
    if (
      isBulletLine(val) ||
      /@|https?:\/\/|www\./i.test(val) ||
      DATE_RANGE_REGEX.test(val) ||
      PROFICIENCY_ONLY_REGEX.test(val) ||
      /\((?:Native|Bilingual|Full Professional|Professional Working|Limited Working|Elementary)/i.test(
        val,
      ) ||
      val.includes(':') ||
      val.length > 130
    ) {
      break;
    }
    trailingIndices.unshift(idx);
  }

  if (trailingIndices.length === 0) return;

  // Prefer multi-word person names first so single-word language/skill items never hijack masthead rescue
  let namePosInTrailing = trailingIndices.findIndex((i) => {
    const candidate = sourceList[i]?.trim() ?? '';
    return candidate.split(/\s+/).length >= 2 && looksLikePersonName(candidate);
  });
  if (namePosInTrailing < 0 && bucketBeforeMain !== 'languages' && bucketBeforeMain !== 'skills') {
    namePosInTrailing = trailingIndices.findIndex((i) => looksLikePersonName(sourceList[i] ?? ''));
  }
  if (namePosInTrailing < 0) return;

  const moveIndices = trailingIndices.slice(namePosInTrailing);
  const rescuedLines = moveIndices.map((i) => sourceList[i]!);
  for (let k = moveIndices.length - 1; k >= 0; k -= 1) {
    sourceList.splice(moveIndices[k]!, 1);
  }
  buckets.header.unshift(...rescuedLines);
}
