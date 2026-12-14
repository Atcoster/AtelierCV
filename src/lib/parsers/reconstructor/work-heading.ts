import { isLikelyProseSentence } from '../experience-heuristics';
import { extractWorkMode } from '../lossless-capture';
import { endsWithSentencePeriod } from '../linkedin-intelligence';
import type { SourceType, WorkExperienceItem, WorkMode } from '@/types';
import {
  isBulletLine,
  isLocationLine,
  makeId,
  makeSourceRef,
  parseDateRange,
  parseEmploymentType,
} from './helpers';
import { DATE_RANGE_REGEX, ROLE_TITLE_HINT_REGEX } from './patterns';

export function buildStackedExperienceItem(params: {
  rawLine: string;
  nextLine: string;
  thirdLine: string;
  sourceType: SourceType;
  fileName?: string;
}): { item: WorkExperienceItem; groupLocation: string } | null {
  const { rawLine, nextLine, thirdLine, sourceType, fileName } = params;
  const dateInfo = parseDateRange(rawLine);
  const hasDelimiter = /\s(?:at|@|\||—|–|-)\s/.test(dateInfo.remainder || rawLine);
  const nextHasDate = DATE_RANGE_REGEX.test(nextLine);
  const thirdHasDate = DATE_RANGE_REGEX.test(thirdLine);

  if (
    dateInfo.startDate ||
    nextHasDate ||
    !thirdHasDate ||
    isBulletLine(nextLine) ||
    isLocationLine(rawLine) ||
    hasDelimiter ||
    rawLine.length > 90 ||
    nextLine.length === 0 ||
    nextLine.length > 100 ||
    endsWithSentencePeriod(rawLine) ||
    endsWithSentencePeriod(nextLine) ||
    isLikelyProseSentence(rawLine) ||
    isLikelyProseSentence(nextLine)
  ) {
    return null;
  }

  const thirdDates = parseDateRange(thirdLine);
  const nextEmp = parseEmploymentType(nextLine);
  const firstEmp = parseEmploymentType(rawLine);
  let company = '';
  let role = '';
  const employmentType = nextEmp.employmentType || firstEmp.employmentType || 'Full-time';

  if (nextEmp.employmentType && !firstEmp.employmentType) {
    role = firstEmp.cleaned || rawLine;
    company = nextEmp.cleaned;
  } else if (ROLE_TITLE_HINT_REGEX.test(rawLine) && !ROLE_TITLE_HINT_REGEX.test(nextLine)) {
    role = firstEmp.cleaned || rawLine;
    company = nextEmp.cleaned || nextLine;
  } else {
    company = firstEmp.cleaned || rawLine;
    role = nextEmp.cleaned || nextLine;
  }

  const locMode =
    thirdDates.remainder && isLocationLine(thirdDates.remainder)
      ? extractWorkMode(thirdDates.remainder)
      : { workMode: '' as WorkMode, cleaned: '' };

  return {
    groupLocation: locMode.cleaned,
    item: {
      id: makeId('exp'),
      company,
      role,
      location: locMode.cleaned,
      workMode: locMode.workMode || extractWorkMode(`${rawLine} ${nextLine}`).workMode,
      employmentType,
      startDate: thirdDates.startDate,
      endDate: thirdDates.endDate,
      isCurrent: thirdDates.isCurrent,
      summary: '',
      highlights: [],
      technologies: [],
      metrics: [],
      sourceRefs: [makeSourceRef(sourceType, fileName, 'workExperience', `${rawLine} / ${nextLine}`, 0.88)],
    },
  };
}

export function createDelimitedExperienceItem(params: {
  rawLine: string;
  dateInfo: ReturnType<typeof parseDateRange>;
  activeGroupCompany: string;
  activeGroupLocation: string;
  sourceType: SourceType;
  fileName?: string;
}): { item: WorkExperienceItem; clearGroupCompany: boolean } {
  const { rawLine, dateInfo, activeGroupCompany, activeGroupLocation, sourceType, fileName } = params;
  const headingEmp = parseEmploymentType(dateInfo.remainder || rawLine);
  const headingText = headingEmp.cleaned || dateInfo.remainder || rawLine;
  let role = '';
  let company = '';
  let location = '';
  let clearGroupCompany = false;

  if (/\s+at\s+/i.test(headingText)) {
    const [r, c] = headingText.split(/\s+at\s+/i);
    role = (r ?? '').trim();
    company = (c ?? '').trim();
    clearGroupCompany = true;
  } else if (headingText.includes('|') || /\s[—–-]\s/.test(headingText)) {
    const parts = headingText.includes('|')
      ? headingText.split('|').map((p) => p.trim())
      : headingText.split(/\s[—–-]\s/).map((p) => p.trim());
    const first = parts[0] ?? '';
    const second = parts[1] ?? '';
    if (!ROLE_TITLE_HINT_REGEX.test(first) && ROLE_TITLE_HINT_REGEX.test(second)) {
      company = first;
      role = second;
    } else {
      role = first;
      company = second;
    }
    location = parts[2] ?? '';
    clearGroupCompany = true;
  } else {
    role = headingText;
    if (activeGroupCompany) {
      company = activeGroupCompany;
      location = activeGroupLocation;
    }
  }

  const locMode = extractWorkMode(location);
  return {
    clearGroupCompany,
    item: {
      id: makeId('exp'),
      company,
      role,
      location: locMode.cleaned,
      workMode: locMode.workMode || extractWorkMode(rawLine).workMode,
      employmentType: headingEmp.employmentType || 'Full-time',
      startDate: dateInfo.startDate,
      endDate: dateInfo.endDate,
      isCurrent: dateInfo.isCurrent,
      summary: '',
      highlights: [],
      technologies: [],
      metrics: [],
      sourceRefs: [makeSourceRef(sourceType, fileName, 'workExperience', rawLine, 0.85)],
    },
  };
}
