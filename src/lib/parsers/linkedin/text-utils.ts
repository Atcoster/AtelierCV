import crypto from 'node:crypto';
import type { LinkedInCsvRow } from './types';

export function makeLinkedInId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

const LINKEDIN_UI_CHROME_LINE_REGEX =
  /^(?:Skip to main content|Home|My Network|Jobs|Messaging|Notifications|Me|For Business|Open to|Add profile section|Enhance profile|Resources|Analytics|Private to you|Contact info|Show credential|Show project|Show all.*|See all.*|Endorsed by .*|\d+\s+endorsements?|\d[\d,+]*\s+(?:connections|followers)|[….]{0,3}\s*(?:see\s+more|show\s+more(?:\s+results)?|more|ver\s+más|mostrar\s+más|más)|1st|2nd|3rd|Page \d+ of \d+|Mostrar más|Ver más|Mostrar credencial|Mostrar todas las.*|Mostrar todos los.*|Enviar mensaje|Conectar|Seguir|Más|Mehr anzeigen|Alle anzeigen|Voir plus|Tout afficher|Meer weergeven|Alles weergeven|Message|Connect|Follow|More|Save to PDF|Open to work|Providing services)$/i;

const TRAILING_TRUNCATION_CHROME_REGEX =
  /\s*(?:…|\.\.\.)\s*(?:see\s+more|show\s+more|more|ver\s+más|mostrar\s+más|más|mehr\s+anzeigen|voir\s+plus|meer\s+weergeven)\s*$/i;

/**
 * Collapses LinkedIn `.visually-hidden` + `aria-hidden` inline string concatenation
 * (e.g. "ExperienceExperience" -> "Experience", "EducaciónEducación" -> "Educación").
 */
export function dedupeInlineLinkedInDoubling(rawLine: string): string {
  const trimmed = rawLine.trim();
  if (trimmed.length >= 4 && trimmed.length % 2 === 0) {
    const half = trimmed.length / 2;
    const first = trimmed.slice(0, half);
    if (first === trimmed.slice(half) && /\p{L}/u.test(first)) {
      return first;
    }
  }
  const spaceDup = trimmed.match(/^(.{4,}?)\s+\1$/);
  if (spaceDup?.[1]) {
    return spaceDup[1];
  }
  return rawLine;
}

export function cleanLinkedInArtifacts(rawText: string): string {
  const dedupedLines: string[] = [];
  let prevTrimmed = '';

  for (const rawLine of rawText.split(/\r?\n/)) {
    const cleanedInline = rawLine.replace(TRAILING_TRUNCATION_CHROME_REGEX, '');
    const unDoubled = dedupeInlineLinkedInDoubling(cleanedInline);
    const trimmed = unDoubled.trim();
    if (trimmed && LINKEDIN_UI_CHROME_LINE_REGEX.test(trimmed)) {
      continue;
    }
    if (trimmed && trimmed === prevTrimmed) {
      continue;
    }
    dedupedLines.push(unDoubled);
    if (trimmed) prevTrimmed = trimmed;
  }

  return dedupedLines
    .join('\n')
    .replace(
      /(?:·\s*|\bFull-time\s*·\s*|\bPart-time\s*·\s*|\bContract\s*·\s*)(\d+\s+(?:yrs?|years?)(?:\s+\d+\s+(?:mos?|months?))?|\d+\s+(?:mos?|months?))\b/gi,
      '',
    )
    .replace(
      /^[ \t]*(Contact|Top Skills|Certifications|Honors-Awards|Languages|Publications|Summary|Experience|Education|Skills|Projects|Volunteering|Volunteer Experience|Recommendations|Kontakt|Top-Kenntnisse|Sprachen|Zertifikate|Zusammenfassung|Berufserfahrung|Ausbildung|Coordonnées|Principales compétences|Expérience|Formation|Contactar|Aptitudes principales|Experiencia|Educación|Contactgegevens|Belangrijkste vaardigheden|Werkervaring|Opleiding)[ \t]*$/gm,
      '\n$1\n',
    )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function parseCsvRows(csvText: string): LinkedInCsvRow[] {
  const normalized = csvText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i]!;
    if (ch === '"') {
      if (inQuotes && normalized[i + 1] === '"') {
        currentField += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\n' && !inQuotes) {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  if (rows.length < 2) return [];

  const headers = (rows[0] ?? []).map((h) => h.toLowerCase());
  const records: LinkedInCsvRow[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const values = rows[i] ?? [];
    const record: LinkedInCsvRow = {};
    headers.forEach((h, idx) => {
      record[h] = values[idx] ?? '';
    });
    records.push(record);
  }
  return records;
}
