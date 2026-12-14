import { detectUnknownSectionHeader, type ExplicitOrphan } from '../lossless-capture';
import { isBulletLine, stripBulletPrefix } from './helpers';
import {
  DATE_RANGE_REGEX,
  DURATION_ONLY_REGEX,
  SECTION_PATTERNS,
  SINGLE_DATE_REGEX,
  type SectionBucket,
} from './patterns';
import { rescueLinkedInSidebarHeader } from './sidebar-rescue';

export function detectSectionHeader(line: string): SectionBucket | null {
  const cleaned = line
    .replace(/^[\s#*•●▪◦\-–—\p{Extended_Pictographic}\uFE0F]+/u, '')
    .replace(/[:\-–—_]+$/, '')
    .trim();
  if (!cleaned || cleaned.length > 56) return null;
  for (const entry of SECTION_PATTERNS) {
    if (entry.regex.test(cleaned)) {
      return entry.bucket;
    }
  }
  return null;
}

function flushUnknownSectionLines(
  activeUnknownHeader: string | null,
  unknownLines: string[],
  explicitOrphans: ExplicitOrphan[],
): void {
  if (!activeUnknownHeader || unknownLines.length === 0) return;
  let pendingProse: string[] = [];
  const flushProse = () => {
    if (pendingProse.length > 0) {
      explicitOrphans.push({
        text: pendingProse.join(' '),
        sourceHint: activeUnknownHeader,
        reason: 'unrecognized-section',
      });
      pendingProse = [];
    }
  };
  for (const raw of unknownLines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      flushProse();
      continue;
    }
    if (isBulletLine(raw)) {
      flushProse();
      const bullet = stripBulletPrefix(trimmed);
      if (bullet) {
        explicitOrphans.push({
          text: bullet,
          sourceHint: activeUnknownHeader,
          reason: 'unrecognized-section',
        });
      }
    } else {
      pendingProse.push(trimmed);
    }
  }
  flushProse();
}

export function splitTextIntoSectionBuckets(cleanedRawText: string): {
  buckets: Record<SectionBucket, string[]>;
  explicitOrphans: ExplicitOrphan[];
} {
  const lines = cleanedRawText.split(/\r?\n/);
  const buckets: Record<SectionBucket, string[]> = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    certifications: [],
    languages: [],
    projects: [],
    volunteer: [],
    recommendations: [],
    publications: [],
    awards: [],
    speaking: [],
    interests: [],
    strengths: [],
    achievements: [],
  };

  let activeBucket: SectionBucket = 'header';
  let bucketBeforeMain: SectionBucket | null = null;
  let seenMainSection = false;
  let activeUnknownHeader: string | null = null;
  let unknownLines: string[] = [];
  const explicitOrphans: ExplicitOrphan[] = [];

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx] ?? '';
    const detected = detectSectionHeader(line);
    if (detected) {
      flushUnknownSectionLines(activeUnknownHeader, unknownLines, explicitOrphans);
      unknownLines = [];
      activeUnknownHeader = null;
      if (!seenMainSection && (detected === 'summary' || detected === 'experience')) {
        seenMainSection = true;
        bucketBeforeMain = activeBucket;
      }
      activeBucket = detected;
      continue;
    }

    if (activeBucket !== 'header') {
      const nextLine = lines[idx + 1]?.trim() ?? '';
      const thirdLine = lines[idx + 2]?.trim() ?? '';
      const looksLikeJobOrCertHeading =
        (activeBucket === 'experience' &&
          (DATE_RANGE_REGEX.test(nextLine) ||
            DURATION_ONLY_REGEX.test(nextLine) ||
            DATE_RANGE_REGEX.test(thirdLine))) ||
        (activeBucket === 'certifications' &&
          (SINGLE_DATE_REGEX.test(nextLine) ||
            /^(?:Issued|Ausgestellt|Délivré|Expedido|Credential)/i.test(nextLine)));

      if (!looksLikeJobOrCertHeading) {
        const unknownHeader = detectUnknownSectionHeader(line);
        if (unknownHeader) {
          flushUnknownSectionLines(activeUnknownHeader, unknownLines, explicitOrphans);
          unknownLines = [];
          activeUnknownHeader = unknownHeader;
          continue;
        }
      }
    }

    if (activeUnknownHeader) {
      unknownLines.push(line);
      continue;
    }
    buckets[activeBucket].push(line);
  }
  flushUnknownSectionLines(activeUnknownHeader, unknownLines, explicitOrphans);
  rescueLinkedInSidebarHeader(buckets, bucketBeforeMain);

  return { buckets, explicitOrphans };
}
