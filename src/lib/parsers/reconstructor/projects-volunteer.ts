import type { ProjectItem, RecommendationItem, SourceType, VolunteerItem } from '@/types';
import { isBulletLine, makeId, makeSourceRef, parseDateRange, stripBulletPrefix } from './helpers';

export function parseProjectLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): ProjectItem[] {
  const items: ProjectItem[] = [];
  let current: ProjectItem | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (isBulletLine(line) && current) {
      current.highlights.push(stripBulletPrefix(line));
      continue;
    }

    const urlMatch = line.match(/https?:\/\/[^\s)]+/i);
    const dateInfo = parseDateRange(line);

    if (!current || dateInfo.startDate || (line.length <= 90 && !line.endsWith('.'))) {
      if (current && current.name && !current.summary && line.endsWith('.')) {
        current.summary = line;
        continue;
      }
      if (current) items.push(current);
      const parts = (dateInfo.remainder || line).split(/\s*(?:\||—|–)\s*/);
      current = {
        id: makeId('proj'),
        name: parts[0]?.replace(urlMatch?.[0] ?? '', '').trim() || 'Project',
        role: parts[1]?.trim() ?? '',
        organization: '',
        startDate: dateInfo.startDate,
        endDate: dateInfo.endDate,
        url: urlMatch?.[0] ?? '',
        summary: '',
        highlights: [],
        technologies: [],
        sourceRefs: [makeSourceRef(sourceType, fileName, 'projects', line, 0.8)],
      };
    } else if (current) {
      current.summary = current.summary ? `${current.summary} ${line}` : line;
    }
  }

  if (current) items.push(current);
  return items;
}

export function parseVolunteerLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): VolunteerItem[] {
  const items: VolunteerItem[] = [];
  for (const raw of lines) {
    const line = stripBulletPrefix(raw.trim());
    if (!line) continue;
    const dateInfo = parseDateRange(line);
    const parts = (dateInfo.remainder || line).split(/\s*(?:\||—|–)\s*|\s+\bat\b\s+/i);
    items.push({
      id: makeId('vol'),
      role: parts[0]?.trim() || 'Volunteer',
      organization: parts[1]?.trim() || 'Community Organization',
      cause: '',
      startDate: dateInfo.startDate,
      endDate: dateInfo.endDate,
      summary: '',
      highlights: [],
      sourceRefs: [makeSourceRef(sourceType, fileName, 'volunteer', line, 0.8)],
    });
  }
  return items;
}

export function parseRecommendationLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): RecommendationItem[] {
  const items: RecommendationItem[] = [];
  const joined = lines.join('\n').trim();
  if (!joined) return items;

  const blocks = joined.split(/\n{2,}/);
  for (const block of blocks) {
    const clean = block.trim();
    if (clean.length < 15) continue;
    const byMatch = clean.match(/(?:—|-)\s*([A-Z][^,\n]+)(?:,\s*([^\n]+))?$/);
    items.push({
      id: makeId('rec'),
      authorName: byMatch?.[1]?.trim() || 'Colleague',
      authorTitle: byMatch?.[2]?.trim() || '',
      authorCompany: '',
      relationship: '',
      quote: byMatch ? clean.slice(0, byMatch.index).trim() : clean,
      date: '',
      sourceRefs: [makeSourceRef(sourceType, fileName, 'recommendations', clean, 0.78)],
    });
  }
  return items;
}
