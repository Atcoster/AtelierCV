import { formatCompactDateValue } from '@/lib/i18n/date-parse';
import type { EducationItem, SourceType } from '@/types';
import { makeId, makeSourceRef, parseDateRange, stripBulletPrefix, stripDateFragment } from './helpers';
import { SINGLE_DATE_REGEX } from './patterns';

function handleEducationMetadata(current: EducationItem, line: string): boolean {
  const courseworkMatch = line.match(/^(?:Coursework|Relevant Coursework|Modules)\s*:\s*(.+)$/i);
  if (courseworkMatch?.[1]) {
    const courses = courseworkMatch[1]
      .split(/[,;•·]/)
      .map((c) => c.trim())
      .filter(Boolean);
    current.coursework.push(...courses);
    return true;
  }

  if (/^(?:Grade|GPA|CGPA|Activities and societies|Honors|Distinction)\s*:/i.test(line)) {
    if (/honors|distinction|cum laude/i.test(line)) {
      current.honors = current.honors ? `${current.honors}; ${line}` : line;
    } else {
      current.gpaOrGrade = current.gpaOrGrade ? `${current.gpaOrGrade}; ${line}` : line;
    }
    return true;
  }
  return false;
}

export function parseEducationLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): EducationItem[] {
  const items: EducationItem[] = [];
  let current: EducationItem | null = null;

  const pushCurrent = () => {
    if (current && (current.institution || current.degree)) {
      current.institution = current.institution || 'Institution (Confirm)';
      current.degree = current.degree || 'Degree / Program';
      items.push(current);
    }
    current = null;
  };

  for (const raw of lines) {
    const line = stripBulletPrefix(raw.trim());
    if (!line) continue;

    // Metadata lines that belong to the current education entry (never create a new entry)
    if (current && handleEducationMetadata(current, line)) {
      continue;
    }

    const dateInfo = parseDateRange(line);
    const singleDate = !dateInfo.startDate ? line.match(SINGLE_DATE_REGEX)?.[1] ?? '' : '';
    const remainder = dateInfo.startDate
      ? dateInfo.remainder
      : singleDate
        ? stripDateFragment(line, singleDate)
        : line;

    // Standalone date line belonging to current education entry that has no dates yet
    if (
      current &&
      (dateInfo.startDate || singleDate) &&
      !current.startDate &&
      !current.endDate &&
      remainder.length < 6
    ) {
      current.startDate = formatCompactDateValue(dateInfo.startDate);
      current.endDate = formatCompactDateValue(dateInfo.endDate || singleDate);
      continue;
    }

    const hasDegreeKeywords =
      /\b(B\.?Sc\.?|M\.?Sc\.?|B\.?A\.?|M\.?A\.?|B\.?Eng\.?|M\.?Eng\.?|BASc|Ph\.?D\.?|MBA|Bachelor|Master|Doctorate|Associate|Diploma|Certificate|Diplom|Magister|Licence|Business Administration|Mediatechnolog(?:y|ie))\b/i.test(
        line,
      );
    const hasSchoolKeywords =
      /\b(University|Institute|College|School|Polytechnic|Academy|Universität|Hochschule|Université|École|Universidad|Hogeschool|Universiteit|Lyceum|SBO|MBO|HBO|Mavo|Havo|VWO|Gymnasium|Lycée|Instituto|Colegio|Applied Sciences|ETH|MIT|TU\s)\b/i.test(
        line,
      );

    // LinkedIn 2-line Education: Line 1 = Institution, Line 2 = Degree / Field · (2011 - 2017)
    if (
      current &&
      !hasSchoolKeywords &&
      !current.degree &&
      !current.startDate &&
      !current.endDate &&
      (dateInfo.startDate || singleDate || hasDegreeKeywords)
    ) {
      const cleanRem = remainder.replace(/[·|]+$/g, '').trim();
      const degParts = cleanRem.split(/\s*,\s*/).filter(Boolean);
      if (degParts[0]) {
        current.degree = degParts[0];
        if (degParts[1] && !current.fieldOfStudy) {
          current.fieldOfStudy = degParts.slice(1).join(', ');
        }
      }
      if (dateInfo.startDate || singleDate) {
        current.startDate = formatCompactDateValue(dateInfo.startDate);
        current.endDate = formatCompactDateValue(dateInfo.endDate || singleDate);
      }
      continue;
    }

    if (hasSchoolKeywords || dateInfo.startDate || (!current && remainder)) {
      if (
        current &&
        !current.degree &&
        hasDegreeKeywords &&
        !hasSchoolKeywords &&
        !dateInfo.startDate
      ) {
        const degParts = remainder.split(/\s*,\s*/).filter(Boolean);
        current.degree = degParts[0] ?? remainder;
        if (degParts[1] && !current.fieldOfStudy) {
          current.fieldOfStudy = degParts.slice(1).join(', ');
        }
        continue;
      }

      pushCurrent();
      const parts = remainder.split(/\s*(?:\||—|–|,)\s*/).filter(Boolean);
      let institution = parts[0] ?? remainder;
      let degree = parts[1] ?? '';
      let fieldOfStudy = parts[2] ?? '';

      if (!hasSchoolKeywords && hasDegreeKeywords && parts.length >= 2) {
        degree = parts[0] ?? '';
        institution = parts[1] ?? '';
      }

      if (/\sin\s+/i.test(degree) && !fieldOfStudy) {
        const [d, f] = degree.split(/\s+in\s+/i);
        degree = d?.trim() ?? degree;
        fieldOfStudy = f?.trim() ?? '';
      }

      current = {
        id: makeId('edu'),
        institution,
        degree,
        fieldOfStudy,
        location: '',
        startDate: formatCompactDateValue(dateInfo.startDate),
        endDate: formatCompactDateValue(dateInfo.endDate || singleDate),
        gpaOrGrade: '',
        honors: '',
        coursework: [],
        sourceRefs: [makeSourceRef(sourceType, fileName, 'education', line, 0.85)],
      };
      continue;
    }

    if (current) {
      if (/gpa|grade|cum laude|distinction|honors/i.test(line)) {
        current.gpaOrGrade = current.gpaOrGrade ? `${current.gpaOrGrade}; ${line}` : line;
      } else if (!current.degree) {
        const degParts = line.split(/\s*,\s*/).filter(Boolean);
        current.degree = degParts[0] ?? line;
        if (degParts[1] && !current.fieldOfStudy) {
          current.fieldOfStudy = degParts.slice(1).join(', ');
        }
      } else if (!current.fieldOfStudy) {
        current.fieldOfStudy = line;
      }
    }
  }

  pushCurrent();
  return items;
}
