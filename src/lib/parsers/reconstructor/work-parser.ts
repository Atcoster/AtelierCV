import {
  isLikelyProseSentence,
  isPlausibleDatelessRoleLine,
} from '../experience-heuristics';
import type { ExplicitOrphan } from '../lossless-capture';
import {
  endsWithSentencePeriod,
  isParagraphOpeningLine,
} from '../linkedin-intelligence';
import type { SourceType, WorkExperienceItem } from '@/types';
import {
  isBulletLine,
  isLocationLine,
  parseDateRange,
  parseEmploymentType,
  peekNonEmptyLine,
  stripBulletPrefix,
} from './helpers';
import { DATE_RANGE_REGEX, DURATION_ONLY_REGEX, PRESENT_ONLY_REGEX } from './patterns';
import {
  buildStackedExperienceItem,
  createDelimitedExperienceItem,
} from './work-heading';
import {
  appendRoleTechnologiesLine,
  applyCompanyLineToCurrent,
  applyLocationLineToCurrent,
  attachDateLineToCurrent,
  extractMetricsFromText,
  finalizeExperienceItem,
} from './work-metadata';

export function parseExperienceLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): { items: WorkExperienceItem[]; orphans: ExplicitOrphan[] } {
  const items: WorkExperienceItem[] = [];
  const orphans: ExplicitOrphan[] = [];
  let current: WorkExperienceItem | null = null;
  let activeGroupCompany = '';
  let activeGroupLocation = '';
  let paragraphs: string[] = [];
  let activeParagraph = '';

  const flushActiveParagraph = () => {
    const clean = activeParagraph.replace(/\s+/g, ' ').trim();
    if (clean) paragraphs.push(clean);
    activeParagraph = '';
  };

  const pushCurrent = () => {
    flushActiveParagraph();
    if (current && (current.role || current.company)) {
      items.push(finalizeExperienceItem(current, paragraphs));
    }
    current = null;
    paragraphs = [];
    activeParagraph = '';
  };

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i]?.trim() ?? '';
    if (!rawLine) {
      flushActiveParagraph();
      continue;
    }

    if (DURATION_ONLY_REGEX.test(rawLine) || PRESENT_ONLY_REGEX.test(rawLine)) continue;

    if (isBulletLine(rawLine)) {
      flushActiveParagraph();
      const bullet = stripBulletPrefix(rawLine);
      if (current) {
        current.highlights.push(bullet);
        extractMetricsFromText(bullet, current.metrics);
      } else if (bullet) {
        orphans.push({ text: bullet, sourceHint: 'Experience', reason: 'orphan-before-first-role' });
      }
      continue;
    }

    // Per-role Skills / Technologies line (common in LinkedIn exports & modern CVs)
    const techMatch = rawLine.match(/^(?:Skills|Technologies|Tech Stack|Tools|Stack)\s*:\s*(.+)$/i);
    if (techMatch?.[1] && current) {
      appendRoleTechnologiesLine(current, techMatch[1]);
      continue;
    }

    const nextLine = peekNonEmptyLine(lines, i, 1);
    const thirdLine = peekNonEmptyLine(lines, i, 2);

    // LinkedIn grouped company header: "Company Name" followed by "3 years 5 months"
    if (
      DURATION_ONLY_REGEX.test(nextLine) &&
      !DATE_RANGE_REGEX.test(rawLine) &&
      rawLine.length <= 80 &&
      !endsWithSentencePeriod(rawLine) &&
      !isLikelyProseSentence(rawLine)
    ) {
      pushCurrent();
      const empInfo = parseEmploymentType(rawLine);
      activeGroupCompany = empInfo.cleaned || rawLine;
      activeGroupLocation = '';
      continue;
    }

    const stacked = buildStackedExperienceItem({ rawLine, nextLine, thirdLine, sourceType, fileName });
    if (stacked) {
      pushCurrent();
      activeGroupCompany = '';
      activeGroupLocation = stacked.groupLocation;
      current = stacked.item;
      let skipped = 0;
      while (i + 1 < lines.length && skipped < 2) {
        i += 1;
        if (lines[i]?.trim()) skipped += 1;
      }
      continue;
    }

    const dateInfo = parseDateRange(rawLine);
    const hasDelimiter = /\s(?:at|@|\||—|–|-)\s/.test(dateInfo.remainder || rawLine);
    const nextHasDate = DATE_RANGE_REGEX.test(nextLine);
    const looksLikeHeading =
      Boolean(dateInfo.startDate) ||
      (hasDelimiter && isPlausibleDatelessRoleLine(rawLine)) ||
      (nextHasDate &&
        rawLine.length <= 100 &&
        !endsWithSentencePeriod(rawLine) &&
        !isLocationLine(rawLine) &&
        !isLikelyProseSentence(rawLine));

    if (looksLikeHeading) {
      if (
        current &&
        !current.startDate &&
        dateInfo.startDate &&
        dateInfo.remainder.length < 40 &&
        !/\s(?:at|@|\||—|–|-)\s/.test(dateInfo.remainder)
      ) {
        attachDateLineToCurrent(current, dateInfo);
        continue;
      }

      pushCurrent();
      const created = createDelimitedExperienceItem({
        rawLine,
        dateInfo,
        activeGroupCompany,
        activeGroupLocation,
        sourceType,
        fileName,
      });
      if (created.clearGroupCompany) activeGroupCompany = '';
      current = created.item;
      continue;
    }

    if (current) {
      if (isLocationLine(rawLine)) {
        activeGroupLocation = applyLocationLineToCurrent(
          current,
          rawLine,
          activeGroupCompany,
          activeGroupLocation,
        );
      } else if (
        !current.company &&
        rawLine.length <= 80 &&
        !endsWithSentencePeriod(rawLine) &&
        !isLikelyProseSentence(rawLine)
      ) {
        applyCompanyLineToCurrent(current, rawLine);
      } else {
        if (activeParagraph && isParagraphOpeningLine(activeParagraph, rawLine)) {
          flushActiveParagraph();
        }
        activeParagraph = activeParagraph ? `${activeParagraph} ${rawLine}` : rawLine;
      }
    } else {
      orphans.push({ text: rawLine, sourceHint: 'Experience', reason: 'orphan-before-first-role' });
    }
  }

  pushCurrent();
  return { items, orphans };
}
