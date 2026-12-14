import {
  ATS_DISCLAIMER,
  ATSReportSchema,
  type ATSCheckItem,
  type CareerProfile,
  type CVDesignConfig,
  type JobAnalysis,
} from '@/types';
import { buildContactAndHeaderChecks } from './ats-contact-checks';
import { buildCvSearchableCorpus } from './ats-corpus';
import { buildFormattingAndLengthChecks } from './ats-formatting-checks';
import { buildHistoryAndStructureChecks } from './ats-history-checks';
import {
  buildKeywordAlignmentChecks,
  buildRequirementEvidenceMatrix,
} from './ats-keyword-checks';
import { matchesBoundaryTerm } from './ats-matching';
import type {
  ATSAnalysisOutput,
  ATSRequirementEvidence,
  RequirementEvidenceStatus,
} from './ats-types';
import { analyzeCvContentQuality, countWords } from './content-checker';

export type { ATSAnalysisOutput, ATSRequirementEvidence, RequirementEvidenceStatus };
export { matchesBoundaryTerm };

/** Evaluates 27-point ATS parseability and CV content quality checks with a requirement evidence matrix. */
export function evaluateAtsCompatibility(input: {
  profile: CareerProfile;
  designConfig: CVDesignConfig;
  jobAnalysis?: JobAnalysis | null;
  targetRole?: string;
}): ATSAnalysisOutput {
  const { profile, designConfig, jobAnalysis, targetRole } = input;
  const corpusLower = buildCvSearchableCorpus(profile, designConfig);
  const hidden = new Set(designConfig.hiddenSections);
  const wordCount = countWords(corpusLower);

  const contactChecks = buildContactAndHeaderChecks(profile, designConfig, hidden);
  const historyChecks = buildHistoryAndStructureChecks(profile);
  const {
    keywordChecks,
    matchedKeywords,
    missingKeywords,
    keywordCoveragePercent,
  } = buildKeywordAlignmentChecks({ profile, corpusLower, jobAnalysis, targetRole });
  const formattingChecks = buildFormattingAndLengthChecks(designConfig, wordCount);

  const atsChecks: ATSCheckItem[] = [
    ...contactChecks,
    ...historyChecks,
    ...keywordChecks,
    ...formattingChecks,
  ];

  // Tier 2: 13 Content & Craft checks
  const contentResult = analyzeCvContentQuality(profile, wordCount);
  const checks: ATSCheckItem[] = [...atsChecks, ...contentResult.checks];

  const requirementMatrix = buildRequirementEvidenceMatrix(
    profile,
    designConfig,
    corpusLower,
    jobAnalysis,
  );

  const passedChecks = checks.filter((c) => c.status === 'pass').length;
  const checkPoints = checks.reduce((sum, c) => {
    if (c.status === 'pass') return sum + 100;
    if (c.status === 'warn') return sum + 65;
    return sum + 20;
  }, 0);
  const structureScore = checkPoints / Math.max(1, checks.length);
  const rawScore = Math.round(structureScore * 0.55 + keywordCoveragePercent * 0.45);
  const score = Math.max(20, Math.min(99, rawScore));

  const summary =
    missingKeywords.length === 0
      ? `Passed ${passedChecks} of ${checks.length} ATS & content checks with strong keyword alignment.`
      : `Passed ${passedChecks} of ${checks.length} checks (${keywordCoveragePercent}% keyword alignment). ${missingKeywords.length} target term${missingKeywords.length > 1 ? 's' : ''} could be clarified if supported by your real experience.`;

  const report = ATSReportSchema.parse({
    score,
    disclaimer: ATS_DISCLAIMER,
    matchedKeywords,
    missingKeywords,
    keywordCoveragePercent,
    checks,
    contentMetrics: {
      ...contentResult.metrics,
      passedChecks,
      totalChecks: checks.length,
    },
    summary,
    evaluatedAt: new Date().toISOString(),
  });

  return { report, requirementMatrix };
}
