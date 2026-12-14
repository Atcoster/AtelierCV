import type { ATSCheckItem, CVDesignConfig } from '@/types';

/** Runs ATS layout/photo safety, font legibility, and length discipline checks (ATS checks 12–14). */
export function buildFormattingAndLengthChecks(
  designConfig: CVDesignConfig,
  wordCount: number,
): ATSCheckItem[] {
  const checks: ATSCheckItem[] = [];

  // 12. ATS-friendly layout / photo safety
  const hasPhoto = Boolean(designConfig.photoSettings.enabled);
  const isTwoColumn = designConfig.layout.columns === 2;
  const isLayoutSafe = designConfig.atsFriendlyMode || (!isTwoColumn && !hasPhoto);
  const layoutSamples: string[] = [];
  if (!designConfig.atsFriendlyMode && isTwoColumn) {
    layoutSamples.push('2-column layout active without ATS-Friendly Mode');
  }
  if (!designConfig.atsFriendlyMode && hasPhoto) {
    layoutSamples.push('Portrait photo enabled (some legacy ATS portals prefer text-only)');
  }

  checks.push({
    id: 'ats-layout-safety',
    category: 'formatting',
    tier: 'ats',
    status: isLayoutSafe ? 'pass' : 'warn',
    label: 'ATS layout & photo parseability',
    detail: isLayoutSafe
      ? 'Single-column stream or ATS-Friendly mode active — preserves clean top-to-bottom parsing.'
      : layoutSamples.join('; '),
    recommendation: isLayoutSafe
      ? undefined
      : 'Enable "ATS-Friendly Mode" when submitting to strict legacy applicant tracking systems.',
    issueSamples: layoutSamples,
  });

  // 13. Font size legibility (>= 9pt)
  const fontSizePt = designConfig.typography.fontSizePt;
  checks.push({
    id: 'ats-font-legibility',
    category: 'formatting',
    tier: 'ats',
    status:
      fontSizePt >= 9 && fontSizePt <= 12
        ? 'pass'
        : fontSizePt >= 8 && fontSizePt <= 13
          ? 'warn'
          : 'fail',
    label: 'Body font size legibility (≥ 9pt)',
    detail: `Body typography set to ${fontSizePt}pt (recommended 9–12pt for print & ATS OCR legibility).`,
    recommendation:
      fontSizePt < 9
        ? 'Increase body font size to at least 9pt so recruiters and OCR parsers can read cleanly.'
        : fontSizePt > 12
          ? 'Reduce body font size to 10–11pt to preserve concise page density.'
          : undefined,
    issueSamples: fontSizePt < 9 || fontSizePt > 12 ? [`Current body size: ${fontSizePt}pt`] : [],
  });

  // 14. Overall length / word count discipline (220-950 words optimal for 1-2 pages)
  checks.push({
    id: 'ats-length-discipline',
    category: 'brevity',
    tier: 'ats',
    status:
      wordCount >= 220 && wordCount <= 950
        ? 'pass'
        : (wordCount >= 100 && wordCount < 220) || (wordCount > 950 && wordCount <= 1300)
          ? 'warn'
          : 'fail',
    label: 'Overall CV length discipline (220–950 words)',
    detail: `${wordCount} words across active CV content (optimal 1–2 page range: 220–950 words).`,
    recommendation:
      wordCount < 220
        ? 'Expand your role highlights and project specifics to give reviewers sufficient substance.'
        : wordCount > 950
          ? 'Trim older or repetitive bullets to stay within the crisp 220–950 word sweet spot.'
          : undefined,
    issueSamples:
      wordCount < 220 || wordCount > 950 ? [`Current word count: ${wordCount}`] : [],
  });

  return checks;
}
