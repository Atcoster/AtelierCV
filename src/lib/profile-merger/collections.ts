import type {
  AdditionalSection,
  CertificationItem,
  InterestItem,
  ProjectItem,
  RecommendationItem,
  UnassignedImportItem,
  VolunteerItem,
} from '@/types';
import {
  appendUniqueByKey,
  mergeEntriesByMatcher,
  mergeSourceRefs,
  norm,
  orFallback,
  uniqueStrings,
} from './primitives';

/** Merges certifications deduplicated by normalized name. */
export function mergeCertifications(
  existing: CertificationItem[],
  incoming: CertificationItem[],
): CertificationItem[] {
  return mergeEntriesByMatcher(existing, incoming, {
    maxItems: 100,
    shouldInclude: (inc) => Boolean(norm(inc.name)),
    findMatchIndex: (out, inc) => out.findIndex((cur) => norm(cur.name) === norm(inc.name)),
    mergeItem: (cur, inc) => ({
      ...cur,
      issuer: orFallback(cur.issuer, inc.issuer),
      issueDate: orFallback(cur.issueDate, inc.issueDate),
      expiryDate: orFallback(cur.expiryDate, inc.expiryDate),
      credentialId: orFallback(cur.credentialId, inc.credentialId),
      credentialUrl: orFallback(cur.credentialUrl, inc.credentialUrl),
      sourceRefs: mergeSourceRefs(cur.sourceRefs, inc.sourceRefs),
    }),
  });
}

/** Merges projects deduplicated by normalized name. */
export function mergeProjects(existing: ProjectItem[], incoming: ProjectItem[]): ProjectItem[] {
  return mergeEntriesByMatcher(existing, incoming, {
    maxItems: 100,
    shouldInclude: (inc) => Boolean(norm(inc.name)),
    findMatchIndex: (out, inc) => out.findIndex((cur) => norm(cur.name) === norm(inc.name)),
    mergeItem: (cur, inc) => ({
      ...cur,
      role: orFallback(cur.role, inc.role),
      organization: orFallback(cur.organization, inc.organization),
      startDate: orFallback(cur.startDate, inc.startDate),
      endDate: orFallback(cur.endDate, inc.endDate),
      url: orFallback(cur.url, inc.url),
      summary: orFallback(cur.summary, inc.summary),
      highlights: uniqueStrings(cur.highlights, inc.highlights),
      technologies: uniqueStrings(cur.technologies, inc.technologies),
      sourceRefs: mergeSourceRefs(cur.sourceRefs, inc.sourceRefs),
    }),
  });
}

/** Merges volunteer entries deduplicated by organization and role. */
export function mergeVolunteer(existing: VolunteerItem[], incoming: VolunteerItem[]): VolunteerItem[] {
  return mergeEntriesByMatcher(existing, incoming, {
    maxItems: 100,
    findMatchIndex: (out, inc) =>
      out.findIndex((cur) => norm(cur.organization) === norm(inc.organization) && norm(cur.role) === norm(inc.role)),
    mergeItem: (cur, inc) => ({
      ...cur,
      cause: orFallback(cur.cause, inc.cause),
      startDate: orFallback(cur.startDate, inc.startDate),
      endDate: orFallback(cur.endDate, inc.endDate),
      summary: orFallback(cur.summary, inc.summary),
      highlights: uniqueStrings(cur.highlights, inc.highlights),
      sourceRefs: mergeSourceRefs(cur.sourceRefs, inc.sourceRefs),
    }),
  });
}

/** Merges additional sections matching sectionType + title and deduplicating inner items. */
export function mergeAdditionalSections(
  existing: AdditionalSection[],
  incoming: AdditionalSection[],
): AdditionalSection[] {
  return mergeEntriesByMatcher(existing, incoming, {
    maxItems: 50,
    clone: (sec) => ({ ...sec, items: [...sec.items] }),
    findMatchIndex: (out, inc) =>
      out.findIndex((cur) => cur.sectionType === inc.sectionType && norm(cur.title) === norm(inc.title)),
    mergeItem: (cur, inc) => ({
      ...cur,
      items: appendUniqueByKey(cur.items, inc.items, (it) => norm(it.title)),
      sourceRefs: mergeSourceRefs(cur.sourceRefs, inc.sourceRefs),
    }),
  });
}

/** Merges title-keyed lists (key achievements, strengths) up to 50 items. */
export function mergeByTitle<T extends { title: string; description?: string }>(existing: T[], incoming: T[]): T[] {
  return appendUniqueByKey(existing, incoming, (item) => norm(item.title), { maxItems: 50 });
}

/** Merges interest tags deduplicated by normalized label up to 50 items. */
export function mergeInterests(existing: InterestItem[], incoming: InterestItem[]): InterestItem[] {
  return appendUniqueByKey(existing, incoming, (item) => norm(item.label), { maxItems: 50 });
}

/** Merges unassigned import snippets deduplicated by normalized text up to 60 items. */
export function mergeUnassignedItems(
  existing: UnassignedImportItem[],
  incoming: UnassignedImportItem[],
): UnassignedImportItem[] {
  return appendUniqueByKey(existing, incoming, (item) => norm(item.text), { maxItems: 60 });
}

/** Merges recommendations deduplicated by author and quote prefix up to 100 items. */
export function mergeRecommendations(
  existing: RecommendationItem[],
  incoming: RecommendationItem[],
): RecommendationItem[] {
  return appendUniqueByKey(
    existing,
    incoming,
    (r) => `${norm(r.authorName)}::${norm(r.quote).slice(0, 40)}`,
    { maxItems: 100 },
  );
}
