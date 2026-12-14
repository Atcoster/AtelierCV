import { formatCompactDateValue } from '@/lib/i18n/date-parse';
import type { CertificationItem, SourceType } from '@/types';
import { makeId, makeSourceRef, stripBulletPrefix, stripDateFragment } from './helpers';
import { SINGLE_DATE_REGEX } from './patterns';

export function parseCertificationLines(
  lines: string[],
  sourceType: SourceType,
  fileName?: string,
): CertificationItem[] {
  const items: CertificationItem[] = [];
  let current: CertificationItem | null = null;

  const pushCurrent = () => {
    if (current && current.name.trim()) {
      items.push(current);
    }
    current = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = stripBulletPrefix(lines[i]?.trim() ?? '');
    if (!line) continue;

    const issuedMatch = line.match(/^(?:Issued|Ausgestellt|Délivré|Expedido)\s+(.+)$/i);
    if (issuedMatch?.[1] && current) {
      const parts = issuedMatch[1].split(/\s*[·|]\s*/);
      const issueDateMatch = parts[0]?.match(SINGLE_DATE_REGEX);
      current.issueDate = formatCompactDateValue(issueDateMatch?.[1] ?? parts[0]?.trim() ?? '');
      for (const p of parts.slice(1)) {
        const expMatch = p.match(/(?:Expires|Gültig bis|Expire)\s+(.+)/i);
        if (expMatch?.[1]) current.expiryDate = formatCompactDateValue(expMatch[1].trim());
        const credMatch = p.match(/(?:Credential ID|Zertifikats-ID|ID)\s+(.+)/i);
        if (credMatch?.[1]) current.credentialId = credMatch[1].trim();
      }
      continue;
    }

    const credIdOnly = line.match(/^(?:Credential ID|Zertifikats-ID)\s*:?\s*(.+)$/i);
    if (credIdOnly?.[1] && current) {
      current.credentialId = credIdOnly[1].trim();
      continue;
    }

    const urlOnly = line.match(/^https?:\/\/[^\s)]+$/i);
    if (urlOnly && current) {
      current.credentialUrl = urlOnly[0];
      continue;
    }

    const dateMatch = line.match(SINGLE_DATE_REGEX);
    const hasDelim = /\s*(?:\||—|–|-|,)\s*/.test(line);

    // LinkedIn 2-line cert: Name then Issuer (short line with no delimiter/date)
    if (
      current &&
      !current.issuer &&
      !current.issueDate &&
      !dateMatch &&
      !hasDelim &&
      line.length <= 64 &&
      !/\b(Certified|Certificate|Certification|Associate|Professional|Specialty|Practitioner|Architect|Administrator)\b/i.test(
        line,
      )
    ) {
      current.issuer = line;
      continue;
    }

    pushCurrent();
    const nextLine = stripBulletPrefix(lines[i + 1]?.trim() ?? '');
    const thirdLine = stripBulletPrefix(lines[i + 2]?.trim() ?? '');
    const nextLooksLikeIssuer =
      Boolean(nextLine) &&
      nextLine.length <= 64 &&
      !SINGLE_DATE_REGEX.test(nextLine) &&
      !/^(?:Issued|Ausgestellt|Délivré|Expedido|Credential|https?:\/\/)/i.test(nextLine) &&
      (/^(?:Issued|Ausgestellt|Délivré|Expedido|Credential)/i.test(thirdLine) ||
        /\b(Services|Inc\.?|Corp\.?|Institute|University|Academy|Foundation|Board|Council)\b/i.test(
          nextLine,
        ));

    const cleaned = dateMatch ? stripDateFragment(line, dateMatch[0]) : line;
    if (nextLooksLikeIssuer) {
      current = {
        id: makeId('cert'),
        name: cleaned,
        issuer: nextLine,
        issueDate: formatCompactDateValue(dateMatch?.[1] ?? ''),
        expiryDate: '',
        credentialId: '',
        credentialUrl: '',
        sourceRefs: [makeSourceRef(sourceType, fileName, 'certifications', `${line} / ${nextLine}`, 0.85)],
      };
      i += 1;
      continue;
    }

    const parts = cleaned.split(/\s*(?:\||—|–|-|,)\s*/).filter(Boolean);
    current = {
      id: makeId('cert'),
      name: parts[0] ?? cleaned,
      issuer: parts[1] ?? '',
      issueDate: dateMatch?.[1] ?? '',
      expiryDate: '',
      credentialId: '',
      credentialUrl: '',
      sourceRefs: [makeSourceRef(sourceType, fileName, 'certifications', line, 0.82)],
    };
  }

  pushCurrent();
  return items;
}
