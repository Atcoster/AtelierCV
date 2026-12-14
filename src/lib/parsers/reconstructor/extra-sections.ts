import type {
  AdditionalSection,
  InterestItem,
  KeyAchievementItem,
  SourceType,
  StrengthItem,
} from '@/types';
import { makeId, makeSourceRef, stripBulletPrefix } from './helpers';
import { SINGLE_DATE_REGEX, type SectionBucket } from './patterns';

export function parseInterestsLines(lines: string[]): InterestItem[] {
  const items: InterestItem[] = [];
  const seen = new Set<string>();
  for (const raw of lines) {
    const cleaned = stripBulletPrefix(raw.trim());
    if (!cleaned) continue;
    for (const token of cleaned.split(/[,|•·;/]/)) {
      const label = token.trim();
      const key = label.toLowerCase();
      if (!label || label.length > 48 || seen.has(key)) continue;
      seen.add(key);
      items.push({ id: makeId('int'), label });
    }
  }
  return items;
}

export function parseStrengthsLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): StrengthItem[] {
  const items: StrengthItem[] = [];
  for (const raw of lines) {
    const line = stripBulletPrefix(raw.trim());
    if (!line) continue;
    const colonIdx = line.indexOf(':');
    const title = colonIdx > 1 && colonIdx < 50 ? line.slice(0, colonIdx).trim() : line;
    const description = colonIdx > 1 && colonIdx < 50 ? line.slice(colonIdx + 1).trim() : '';
    items.push({
      id: makeId('str'),
      title: title.slice(0, 80),
      description,
      icon: 'sparkles',
      sourceRefs: [makeSourceRef(sourceType, fileName, 'strengths', line, 0.8)],
    });
  }
  return items;
}

export function parseAchievementsLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): KeyAchievementItem[] {
  const items: KeyAchievementItem[] = [];
  for (const raw of lines) {
    const line = stripBulletPrefix(raw.trim());
    if (!line) continue;
    const metricMatch = line.match(/(?:\$[\d,.]+[KMB]?|\d+(?:\.\d+)?%|\d+[xX]\b)/);
    const colonIdx = line.indexOf(':');
    const title = colonIdx > 1 && colonIdx < 60 ? line.slice(0, colonIdx).trim() : line;
    const description = colonIdx > 1 && colonIdx < 60 ? line.slice(colonIdx + 1).trim() : '';
    items.push({
      id: makeId('ach'),
      title: title.slice(0, 100),
      metric: metricMatch?.[0] ?? '',
      description,
      icon: 'trophy',
      sourceRefs: [makeSourceRef(sourceType, fileName, 'keyAchievements', line, 0.8)],
    });
  }
  return items;
}

export function buildAdditionalSections(
  buckets: Record<SectionBucket, string[]>,
  sourceType: SourceType,
  fileName?: string,
): AdditionalSection[] {
  const additionalSections: AdditionalSection[] = [];
  const extraBuckets: Array<{
    key: 'publications' | 'awards' | 'speaking';
    title: string;
  }> = [
    { key: 'publications', title: 'Publications' },
    { key: 'awards', title: 'Honors & Awards' },
    { key: 'speaking', title: 'Speaking & Talks' },
  ];

  for (const extra of extraBuckets) {
    const extraLines = buckets[extra.key].map((l) => stripBulletPrefix(l.trim())).filter(Boolean);
    if (extraLines.length > 0) {
      additionalSections.push({
        id: makeId('add'),
        sectionType: extra.key,
        title: extra.title,
        items: extraLines.map((line) => ({
          id: makeId('add-item'),
          title: line,
          subtitle: '',
          date: line.match(SINGLE_DATE_REGEX)?.[1] ?? '',
          description: '',
          url: '',
        })),
        sourceRefs: [makeSourceRef(sourceType, fileName, extra.key, extraLines[0], 0.8)],
      });
    }
  }
  return additionalSections;
}
