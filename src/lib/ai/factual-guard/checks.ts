import type { SourceRef } from '@/types';
import {
  DURATION_UNIT_REGEX,
  METRIC_PATTERN,
  NON_EMPLOYER_WORDS,
  SENSITIVE_TECH_TERMS,
  type VerifiedEvidenceEntry,
} from './types';

export function extractCanonicalNumbers(text: string): Set<number> {
  const result = new Set<number>();
  const pattern =
    /(?:[$€£]|CHF\s*)?(\d{1,3}(?:\s\d{3})+|\d+(?:[.,]\d{3})*(?:[.,]\d+)?)\s*([kmb])?\b/gi;
  for (const match of text.matchAll(pattern)) {
    const rawNum = (match[1] ?? '').trim();
    const suffix = (match[2] ?? '').toLowerCase();
    if (!rawNum) continue;

    let base: number;
    if (/^\d{1,3}(?:[.,\s]\d{3})+$/.test(rawNum)) {
      base = Number(rawNum.replace(/[.,\s]/g, ''));
    } else {
      base = Number(rawNum.replace(',', '.'));
    }
    if (!Number.isFinite(base)) continue;

    const multiplier =
      suffix === 'k' ? 1_000 : suffix === 'm' ? 1_000_000 : suffix === 'b' ? 1_000_000_000 : 1;
    result.add(Math.round(base * multiplier * 100) / 100);
  }
  return result;
}

function hasWholeTerm(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startsWord = /^[a-zA-Z0-9_]/.test(term);
  const endsWord = /[a-zA-Z0-9_]$/.test(term);
  const prefix = startsWord ? '(?:^|[^a-zA-Z0-9_])' : '(?:^|[\\s,;/|(\\[{:"\'])';
  const suffix = endsWord ? '(?:$|[^a-zA-Z0-9_+#])' : '(?:$|[\\s,;/|)\\]}:."\'!?])';
  return new RegExp(`${prefix}${escaped}${suffix}`, 'i').test(text);
}

export function checkMetricsAndYears(input: {
  generatedText: string;
  verifiedMetrics: Set<string>;
  verifiedYears: Set<string>;
  allowedLower: string;
  allowedCompact: string;
  allowedCanonicalNumbers: Set<number>;
  skipDurationUnits: boolean;
}): string[] {
  const warnings: string[] = [];
  const generatedMetrics = input.generatedText.match(METRIC_PATTERN) ?? [];

  for (const metric of generatedMetrics) {
    if (input.skipDurationUnits && DURATION_UNIT_REGEX.test(metric.trim())) {
      continue;
    }
    const norm = metric.toLowerCase().replace(/\s+/g, '');
    if (
      input.verifiedMetrics.has(norm) ||
      input.allowedLower.includes(norm) ||
      input.allowedCompact.includes(norm)
    ) {
      continue;
    }
    if (!metric.endsWith('%') && !DURATION_UNIT_REGEX.test(metric.trim())) {
      const metricNumbers = extractCanonicalNumbers(metric);
      if (
        metricNumbers.size > 0 &&
        Array.from(metricNumbers).every((num) => input.allowedCanonicalNumbers.has(num))
      ) {
        continue;
      }
    }
    warnings.push(
      `Metric "${metric}" is not present in your verified Career Profile — please confirm before keeping it.`,
    );
  }

  const currentYear = String(new Date().getFullYear());
  const genYears = input.generatedText.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  for (const year of genYears) {
    if (year !== currentYear && !input.verifiedYears.has(year) && !input.allowedLower.includes(year)) {
      warnings.push(
        `Year "${year}" does not match dates in your verified profile — verify accuracy.`,
      );
    }
  }

  return warnings;
}

export function collectEvidenceLinks(
  generatedText: string,
  evidenceEntries: VerifiedEvidenceEntry[],
): { evidenceUsed: string[]; sourceRefs: SourceRef[] } {
  const genLower = generatedText.toLowerCase();
  const evidenceUsed: string[] = [];
  const sourceRefs: SourceRef[] = [];

  for (const entry of evidenceEntries) {
    const tokens = entry.label
      .toLowerCase()
      .split(/[\s—,-]+/)
      .filter((t) => t.length >= 4);
    if (!tokens.some((tok) => genLower.includes(tok))) continue;

    evidenceUsed.push(entry.label);
    const primaryRef = entry.refs[0];
    sourceRefs.push({
      id: primaryRef?.id,
      sourceType: primaryRef?.sourceType ?? 'manual',
      fileName: primaryRef?.fileName,
      sectionHint: entry.section,
      extractedAt: primaryRef?.extractedAt,
      confidence: primaryRef?.confidence ?? 0.9,
      snippet: entry.label,
    });
  }

  return { evidenceUsed, sourceRefs };
}

export function checkTechAndEmployers(generatedText: string, combinedAllowed: string): string[] {
  const warnings: string[] = [];

  for (const term of SENSITIVE_TECH_TERMS) {
    if (hasWholeTerm(generatedText, term) && !hasWholeTerm(combinedAllowed, term)) {
      warnings.push(
        `Technology "${term}" was mentioned but is not listed in your verified skills or experience.`,
      );
    }
  }

  const employerCandidates = new Set<string>();
  for (const m of generatedText.matchAll(
    /\b(?:at|joined)\s+([A-Z][A-Za-z0-9&.'-]*(?:\s+(?:of\s+)?[A-Z][A-Za-z0-9&.'-]*){0,3})/g,
  )) {
    const candidate = (m[1] ?? '').trim().replace(/[.,;:!?]+$/, '');
    if (candidate.length >= 2) employerCandidates.add(candidate);
  }

  for (const m of generatedText.matchAll(
    /\b([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,3}\s+(?:Inc\.?|Corp\.?|Corporation|LLC|Ltd\.?|Limited|GmbH|AG|BV|PLC))\b/g,
  )) {
    const candidate = (m[1] ?? '').trim().replace(/[.,;:!?]+$/, '');
    if (candidate.length >= 4) employerCandidates.add(candidate);
  }

  for (const candidate of employerCandidates) {
    const lower = candidate.toLowerCase();
    if (NON_EMPLOYER_WORDS.has(lower)) continue;
    if (combinedAllowed.includes(lower)) continue;
    if (/\b(?:Conf|Conference|Summit|Meetup|Workshop|Hackathon|Symposium)$/i.test(candidate)) {
      continue;
    }
    const sigWords = lower.split(/\s+/).filter((w) => w.length >= 3 && !NON_EMPLOYER_WORDS.has(w));
    if (sigWords.length === 0) continue;
    if (!sigWords.every((w) => combinedAllowed.includes(w))) {
      warnings.push(
        `Employer or organization "${candidate}" is not present in your verified Career Profile — verify before keeping it.`,
      );
    }
  }

  return warnings;
}
