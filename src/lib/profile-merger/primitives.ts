import type { CareerProfile, ProfileLink, SourceRef } from '@/types';
import { normalizeDateKey } from '../profile-match-keys';

const PRESENT_WORDS = new Set([
  'present', 'current', 'now', 'ongoing', 'actualidad', 'heden', 'heute', 'présent',
]);

/** Normalizes text for case- and whitespace-insensitive comparison. */
export function norm(value: string | undefined | null): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Normalizes a URL for deduplication comparisons. */
export function normUrl(url: string | undefined | null): string {
  return (url ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
}

/** Returns true when a date string represents an ongoing/present label. */
export function isPresentString(value: string | undefined | null): boolean {
  return PRESENT_WORDS.has(norm(value));
}

/** Returns trimmed primary string when non-empty, otherwise fallback. */
export function orFallback(primary: string, fallback: string): string {
  return primary.trim() || fallback;
}

/** Returns primary array when non-empty, otherwise fallback (or empty array). */
export function nonEmptyOrFallback<T>(primary: T[] | undefined, fallback: T[] | undefined): T[] {
  return primary && primary.length > 0 ? primary : fallback ?? [];
}

/** Extracts the 4-digit year from a normalized date key, or 0 if unavailable. */
export function extractYear(raw: string): number {
  const key = normalizeDateKey(raw);
  return key.length >= 4 ? Number(key.slice(0, 4)) : 0;
}

/** Appends unique items from incoming into existing using a normalized deduplication key. */
export function appendUniqueByKey<T>(
  existing: readonly T[],
  incoming: readonly T[],
  getKey: (item: T) => string,
  options?: { transform?: (item: T) => T; maxItems?: number },
): T[] {
  const out: T[] = [...existing];
  const seen = new Set(existing.map(getKey).filter(Boolean));
  const maxItems = options?.maxItems;
  for (const item of incoming) {
    const candidate = options?.transform ? options.transform(item) : item;
    const key = getKey(candidate);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(candidate);
    if (maxItems !== undefined && out.length >= maxItems) break;
  }
  return maxItems !== undefined ? out.slice(0, maxItems) : out;
}

export interface EntryMergeOptions<T> {
  maxItems: number;
  clone?: (item: T) => T;
  shouldInclude?: (item: T) => boolean;
  findMatchIndex: (out: readonly T[], inc: T, matchedIndices: ReadonlySet<number>) => number;
  mergeItem: (cur: T, inc: T) => T;
  trackMatchedIndices?: boolean;
}

/** Merges incoming items into existing items by matching predicate, appending unmatched items and clamping length. */
export function mergeEntriesByMatcher<T>(
  existing: readonly T[],
  incoming: readonly T[],
  options: EntryMergeOptions<T>,
): T[] {
  const clone = options.clone ?? ((item: T) => ({ ...item }));
  const out = existing.map(clone);
  const matchedIndices = new Set<number>();

  for (const inc of incoming) {
    if (options.shouldInclude && !options.shouldInclude(inc)) continue;
    const matchIdx = options.findMatchIndex(out, inc, matchedIndices);
    if (matchIdx >= 0) {
      if (options.trackMatchedIndices) matchedIndices.add(matchIdx);
      out[matchIdx] = options.mergeItem(out[matchIdx]!, inc);
    } else {
      out.push(inc);
    }
  }
  return out.slice(0, options.maxItems);
}

/** Deduplicates and appends string entries preserving order. */
export function uniqueStrings(existing: string[], incoming: string[]): string[] {
  return appendUniqueByKey(existing, incoming, (s) => norm(s), { transform: (s) => s.trim() });
}

/** Merges source provenance references without duplicates. */
export function mergeSourceRefs(existing: SourceRef[], incoming: SourceRef[]): SourceRef[] {
  return appendUniqueByKey(
    existing,
    incoming,
    (r) => `${r.sourceType}::${norm(r.fileName)}::${norm(r.sectionHint)}`,
  );
}

/** Merges profile links deduplicated by normalized URL. */
export function mergeLinks(existing: ProfileLink[], incoming: ProfileLink[]): ProfileLink[] {
  return appendUniqueByKey(existing, incoming, (l) => normUrl(l.url));
}

/** Preserves an existing uploaded photo when present, otherwise adopts the incoming photo. */
export function pickPhotoConfig(
  base: CareerProfile['personalDetails']['photoConfig'],
  incoming: CareerProfile['personalDetails']['photoConfig'],
): CareerProfile['personalDetails']['photoConfig'] {
  return base.dataUrl || base.assetId ? base : incoming;
}
