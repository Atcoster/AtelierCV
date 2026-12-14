import type { ATSReport, CareerProfile, JobAnalysis } from '@/types';

export type CheckFilter = 'all' | 'ats' | 'content';

export interface ATSRequirementEvidence {
  requirement: string;
  importance: 'must-have' | 'preferred' | 'bonus';
  status: 'Verified Evidence' | 'Partial Match' | 'Needs Confirmation';
  evidence: string;
}

export interface EvidenceRow {
  label: string;
  importance: 'must-have' | 'preferred' | 'bonus';
  evidence: string;
  status: 'verified' | 'partial' | 'missing';
}

/**
 * Derive requirement-to-evidence rows from server matrix or client-side job analysis matching.
 */
export function deriveEvidenceRows(
  serverMatrix: ATSRequirementEvidence[] | null,
  jobAnalysis: JobAnalysis | null,
  profile: CareerProfile,
): EvidenceRow[] {
  if (serverMatrix && serverMatrix.length > 0) {
    return serverMatrix.map((row) => ({
      label: row.requirement,
      importance: row.importance,
      evidence: row.evidence,
      status:
        row.status === 'Verified Evidence'
          ? 'verified'
          : row.status === 'Partial Match'
            ? 'partial'
            : 'missing',
    }));
  }

  const requirements = jobAnalysis?.analysis.requirements ?? [];
  if (requirements.length === 0) return [];

  const searchableText = [
    profile.headline,
    profile.summary,
    ...profile.skills.map((s) => s.name),
    ...profile.workExperience.flatMap((w) => [
      w.role,
      w.company,
      w.summary,
      ...w.highlights,
      ...w.technologies,
    ]),
    ...profile.projects.flatMap((p) => [p.name, p.summary, ...p.technologies]),
    ...profile.certifications.map((c) => c.name),
  ]
    .join(' ')
    .toLowerCase();

  return requirements.slice(0, 12).map((req) => {
    const words = req.label
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((w) => w.length >= 3);
    const exactMatch = searchableText.includes(req.label.toLowerCase());
    const matchedWords = words.filter((w) => searchableText.includes(w));
    const status: EvidenceRow['status'] = exactMatch
      ? 'verified'
      : matchedWords.length >= Math.max(1, Math.ceil(words.length / 2))
        ? 'partial'
        : 'missing';

    return {
      label: req.label,
      importance: req.importance,
      evidence: '',
      status,
    };
  });
}

/**
 * Partition report missing keywords into partial vs strictly missing groups.
 */
export function partitionMissingKeywords(
  report: ATSReport | null,
  profile: CareerProfile,
): { partialKeywords: string[]; strictMissingKeywords: string[] } {
  if (!report) {
    return { partialKeywords: [], strictMissingKeywords: [] };
  }

  const corpus = [
    profile.headline,
    profile.summary,
    ...profile.skills.map((s) => s.name),
    ...profile.workExperience.flatMap((w) => w.highlights),
  ]
    .join(' ')
    .toLowerCase();

  const partialKeywords = report.missingKeywords.filter((kw) => {
    const parts = kw.toLowerCase().split(/\s+/).filter((p) => p.length > 2);
    return parts.length > 1 && parts.some((p) => corpus.includes(p));
  });

  const partialSet = new Set(partialKeywords);
  const strictMissingKeywords = report.missingKeywords.filter(
    (kw) => !partialSet.has(kw),
  );

  return { partialKeywords, strictMissingKeywords };
}
