import type { ATSCheckItem, CareerProfile, CVDesignConfig, JobAnalysis } from '@/types';
import { findEvidenceSnippet } from './ats-corpus';
import { getMeaningfulTokens, matchesBoundaryTerm, matchKeywordSet } from './ats-matching';
import type { ATSRequirementEvidence, RequirementEvidenceStatus } from './ats-types';

export interface KeywordCheckSummary {
  keywordChecks: ATSCheckItem[];
  matchedKeywords: string[];
  missingKeywords: string[];
  keywordCoveragePercent: number;
}

/** Runs target keyword alignment and must-have skill alignment (ATS checks 10–11). */
export function buildKeywordAlignmentChecks(input: {
  profile: CareerProfile;
  corpusLower: string;
  jobAnalysis?: JobAnalysis | null;
  targetRole?: string;
}): KeywordCheckSummary {
  const { profile, corpusLower, jobAnalysis, targetRole } = input;

  // 10. Job keyword match coverage
  const targetKeywords = jobAnalysis
    ? Array.from(
        new Set([
          ...jobAnalysis.analysis.mustHaveSkills,
          ...jobAnalysis.analysis.niceToHaveSkills,
          ...jobAnalysis.analysis.keywords,
        ]),
      )
    : targetRole
      ? targetRole
          .split(/[\s,/|—-]+/)
          .map((w) => w.trim())
          .filter((w) => w.length >= 3)
      : profile.skills.slice(0, 8).map((s) => s.name);

  const {
    matched: matchedKeywords,
    missing: missingKeywords,
    coveragePercent: keywordCoveragePercent,
  } = matchKeywordSet(corpusLower, targetKeywords);

  const keywordCheck: ATSCheckItem = {
    id: 'ats-keywords',
    category: 'keywords',
    tier: 'ats',
    status:
      keywordCoveragePercent >= 75
        ? 'pass'
        : keywordCoveragePercent >= 45
          ? 'warn'
          : 'fail',
    label: 'Target keyword alignment',
    detail:
      targetKeywords.length > 0
        ? `Matched ${matchedKeywords.length} of ${targetKeywords.length} target keywords (${keywordCoveragePercent}%).`
        : 'General ATS readability evaluated (no target job description attached).',
    recommendation:
      missingKeywords.length > 0
        ? `Address missing terms if genuinely part of your background: ${missingKeywords.slice(0, 6).join(', ')}.`
        : undefined,
    issueSamples: missingKeywords.slice(0, 6),
  };

  // 11. Must-have skill alignment
  const mustHaveList = jobAnalysis
    ? Array.from(
        new Set([
          ...jobAnalysis.analysis.mustHaveSkills,
          ...jobAnalysis.analysis.requirements
            .filter((r) => r.importance === 'must-have')
            .map((r) => r.label),
        ]),
      )
    : [];

  let mustHaveStatus: ATSCheckItem['status'] = 'pass';
  let mustHaveDetail = '';
  let mustHaveRec: string | undefined;
  let mustHaveSamples: string[] = [];

  if (mustHaveList.length > 0) {
    const mustMatch = matchKeywordSet(corpusLower, mustHaveList);
    mustHaveStatus =
      mustMatch.coveragePercent >= 75
        ? 'pass'
        : mustMatch.coveragePercent >= 45
          ? 'warn'
          : 'fail';
    mustHaveDetail = `Matched ${mustMatch.matched.length} of ${mustHaveList.length} must-have requirements (${mustMatch.coveragePercent}%).`;
    mustHaveSamples = mustMatch.missing.slice(0, 5);
    if (mustMatch.missing.length > 0) {
      mustHaveRec = `Surface verified evidence for missing must-have skills if you hold them: ${mustMatch.missing.slice(0, 4).join(', ')}.`;
    }
  } else {
    const expCorpus = profile.workExperience
      .flatMap((w) => [w.role, w.summary, ...w.highlights, ...w.technologies])
      .join(' ')
      .toLowerCase();
    const coreSkills = profile.skills.slice(0, 8).map((s) => s.name);
    const evidencedSkills = coreSkills.filter((sk) => matchesBoundaryTerm(expCorpus, sk));
    const unevidenced = coreSkills.filter((sk) => !matchesBoundaryTerm(expCorpus, sk));

    mustHaveStatus =
      profile.skills.length === 0
        ? 'fail'
        : profile.skills.length >= 5 && evidencedSkills.length >= Math.min(3, coreSkills.length)
          ? 'pass'
          : 'warn';
    mustHaveDetail =
      profile.skills.length === 0
        ? 'No core skills listed to evaluate role alignment.'
        : `${evidencedSkills.length} of ${coreSkills.length} core skills are reinforced inside work experience bullets.`;
    mustHaveSamples = unevidenced.slice(0, 4);
    if (mustHaveStatus !== 'pass') {
      mustHaveRec = 'Back up your listed core skills inside role highlights and project outcomes.';
    }
  }

  const mustHaveCheck: ATSCheckItem = {
    id: 'ats-must-have-skills',
    category: 'keywords',
    tier: 'ats',
    status: mustHaveStatus,
    label: 'Must-have skill alignment',
    detail: mustHaveDetail,
    recommendation: mustHaveRec,
    issueSamples: mustHaveSamples,
  };

  return {
    keywordChecks: [keywordCheck, mustHaveCheck],
    matchedKeywords,
    missingKeywords,
    keywordCoveragePercent,
  };
}

/** Maps job requirements to concrete profile evidence or confirmation prompts. */
export function buildRequirementEvidenceMatrix(
  profile: CareerProfile,
  designConfig: CVDesignConfig,
  corpusLower: string,
  jobAnalysis?: JobAnalysis | null,
): ATSRequirementEvidence[] {
  return (jobAnalysis?.analysis.requirements ?? []).map((req) => {
    const evidence = findEvidenceSnippet(profile, req.label, designConfig);
    const tokens = getMeaningfulTokens(req.label);
    const tokenHits = tokens.filter((t) => matchesBoundaryTerm(corpusLower, t)).length;

    let status: RequirementEvidenceStatus = 'Needs Confirmation';
    let resolvedEvidence = evidence;

    if (
      evidence ||
      (tokens.length > 0 &&
        (tokenHits === tokens.length ||
          (tokens.length >= 3 && tokenHits >= Math.ceil(tokens.length * 0.65))))
    ) {
      status = 'Verified Evidence';
      resolvedEvidence = evidence || 'Evidenced across verified experience & skills';
    } else if (tokens.length > 1 && tokenHits >= Math.max(1, Math.floor(tokens.length * 0.4))) {
      status = 'Partial Match';
      resolvedEvidence = 'Partial keyword overlap in profile — add explicit detail if applicable';
    } else {
      status = 'Needs Confirmation';
      resolvedEvidence = 'Not currently evidenced in profile; confirm before adding.';
    }

    return {
      requirement: req.label,
      importance: req.importance,
      status,
      evidence: resolvedEvidence,
    };
  });
}
