import { CareerProfileSchema, type CareerProfile, type JobAnalysis, type JobApplication } from '@/types';
import { computeProfileCompletion } from '@/components/dashboard/formatters';
import { normalizeSkillCanonical } from '@/lib/profile-match-keys';
import type { GapColumnData, GapStatus } from './skills-gap-evidence-grid';
import type {
  InlineFieldFix,
  ProfilePatchResult,
  ProfileQuickPatch,
  QualityFixApiResponse,
  SkillsGapEvidenceItem,
  SkillsGapResult,
} from './types';

export interface ProfileResponseShape {
  profile?: unknown;
  profileId?: string;
  label?: string;
  completenessScore?: number;
  previous?: { headline: string; summary: string };
  error?: string;
}

export async function runProfilePatchRequest(
  activeProfileId: string | null,
  patch: ProfileQuickPatch,
  fallbackError: string,
): Promise<{ result: ProfilePatchResult; updated: CareerProfile | null; score: number }> {
  const res = await fetch('/api/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profileId: activeProfileId ?? undefined, ...patch }),
  });
  const data = (await res.json().catch(() => ({}))) as ProfileResponseShape;
  if (!res.ok || !data.profileId || !data.previous) {
    throw new Error(data.error || fallbackError);
  }
  const updated = data.profile ? CareerProfileSchema.parse(data.profile) : null;
  const score =
    typeof data.completenessScore === 'number'
      ? data.completenessScore
      : updated
        ? computeProfileCompletion(updated)
        : 0;
  return {
    result: { profileId: data.profileId, previous: data.previous, completenessScore: score },
    updated,
    score,
  };
}

export async function runQualityFixRequest(
  activeProfileId: string | null,
  payload: {
    cvId?: string;
    jobAnalysisId?: string;
    targetRole?: string;
    locale?: string;
    syncProfile?: boolean;
    checkIds?: 'all-safe' | string[];
    inlineFix?: InlineFieldFix;
  },
  fallbackError: string,
): Promise<QualityFixApiResponse> {
  const res = await fetch('/api/tools/quality-fix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      profileId: activeProfileId ?? undefined,
      ...payload,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as QualityFixApiResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  return data;
}

export async function patchApplicationOutreachNote(
  app: JobApplication,
  summary: string,
  fallbackError: string,
): Promise<JobApplication> {
  const stamp = new Date().toISOString().slice(0, 10);
  const nextLine = `[${stamp}] ${summary.trim()}`;
  const notes = app.notes.trim() ? `${nextLine}\n${app.notes.trim()}` : nextLine;
  const res = await fetch(`/api/applications/${encodeURIComponent(app.id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      followUpAt: stamp,
      nextStep: summary.slice(0, 200),
      notes: notes.slice(0, 4000),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { application?: JobApplication; error?: string };
  if (!res.ok || !data.application) {
    throw new Error(data.error || fallbackError);
  }
  return data.application;
}

export async function runCareerToolRequest<T>(
  endpoint: string,
  body: Record<string, unknown>,
  signal: AbortSignal | undefined,
  fallbackError: string,
): Promise<T> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  return data;
}

export function unwrapList<T>(raw: unknown, key: string): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object' && key in raw) {
    const val = (raw as Record<string, unknown>)[key];
    return Array.isArray(val) ? (val as T[]) : [];
  }
  return [];
}

export async function importJobFromUrlRequest(
  jobUrl: string,
  fallbackError: string,
): Promise<{ jobAnalysis: JobAnalysis; fetchWarning?: string }> {
  const res = await fetch('/api/analyze/opportunity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobUrl: jobUrl.trim() }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    jobAnalysis?: JobAnalysis;
    vacancyDetails?: { fetchWarning?: string };
    error?: string;
  };
  if (!res.ok || !data.jobAnalysis) {
    throw new Error(data.error || fallbackError);
  }
  return {
    jobAnalysis: data.jobAnalysis,
    fetchWarning: data.vacancyDetails?.fetchWarning,
  };
}

export function buildSkillsGapColumns(
  result: SkillsGapResult | null,
  t: (key: string) => string,
): GapColumnData[] {
  if (!result) return [];
  const pick = (status: GapStatus, fallback: string[]): SkillsGapEvidenceItem[] => {
    const items = result.evidenceItems.filter((item) => item.status === status);
    return items.length > 0 ? items : fallback.map((skill) => ({ skill, tier: 'must-have', status }));
  };
  return [
    { status: 'verified', title: t('tools.gapVerifiedMatches'), empty: t('tools.gapNoneDetected'), tone: 'success', items: pick('verified', result.verifiedMatches) },
    { status: 'partial', title: t('tools.gapPartialEvidence'), empty: t('tools.gapNoPartial'), tone: 'warning', items: pick('partial', result.partialEvidence) },
    { status: 'missing', title: t('tools.gapMissingSkills'), empty: t('tools.gapNoMissing'), tone: 'danger', items: pick('missing', result.missingSkills) },
  ];
}

export function getMissingPartialSkills(columns: GapColumnData[], existingSkillKeys: Set<string>): string[] {
  const partialCol = columns.find((c) => c.status === 'partial');
  if (!partialCol) return [];
  return partialCol.items.map((item) => item.skill).filter((s) => !existingSkillKeys.has(normalizeSkillCanonical(s).key));
}

export function resolveInitialInterviewTarget(analyses: JobAnalysis[], applications: JobApplication[]) {
  const analysis = analyses[0];
  if (analysis) return { analysisId: analysis.id, companyName: analysis.companyName, targetRole: analysis.jobTitle, jobDescription: analysis.rawDescription };
  const app = applications.find((a) => a.status !== 'archived' && a.status !== 'rejected');
  return app ? { analysisId: '', companyName: app.companyName, targetRole: app.roleTitle, jobDescription: '' } : null;
}
