import type { CareerProfile } from '@/types';
import {
  checkMetricsAndYears,
  checkTechAndEmployers,
  collectEvidenceLinks,
  extractCanonicalNumbers,
} from './checks';
import { collectVerifiedCorpus } from './corpus';
import type { FactualIntegrityReport } from './types';

export function verifyFactualIntegrity(input: {
  generatedText: string;
  profile: CareerProfile;
  extraAllowedTerms?: string[];
  skipDurationUnits?: boolean;
}): FactualIntegrityReport {
  const { generatedText, profile, extraAllowedTerms = [], skipDurationUnits = false } = input;
  const { corpusLower, verifiedMetrics, verifiedYears, evidenceEntries } =
    collectVerifiedCorpus(profile);

  const allowedLower = extraAllowedTerms.map((t) => t.toLowerCase()).join(' ');
  const allowedCompact = allowedLower.replace(/\s+/g, '');
  const allowedCanonicalNumbers = extractCanonicalNumbers(extraAllowedTerms.join(' '));
  const combinedAllowed = `${corpusLower} ${allowedLower}`;

  // 1 & 2. Check all numeric metrics and years against verified profile + allowed terms
  const metricAndYearWarnings = checkMetricsAndYears({
    generatedText,
    verifiedMetrics,
    verifiedYears,
    allowedLower,
    allowedCompact,
    allowedCanonicalNumbers,
    skipDurationUnits,
  });

  // 3. Link back to verified evidence items whose keywords appear in the generated text
  const { evidenceUsed, sourceRefs } = collectEvidenceLinks(generatedText, evidenceEntries);

  // 4 & 5. Verify sensitive tech claims and employer/organization citations
  const entityWarnings = checkTechAndEmployers(generatedText, combinedAllowed);

  const factualWarnings = [...metricAndYearWarnings, ...entityWarnings];

  return {
    isGrounded: factualWarnings.length === 0,
    factualWarnings: Array.from(new Set(factualWarnings)),
    evidenceUsed: Array.from(new Set(evidenceUsed)).slice(0, 8),
    sourceRefs: sourceRefs.slice(0, 8),
  };
}
