import type {
  ApplicationPriority,
  ExtractedVacancy,
  JobAnalysis,
  JobApplication,
} from '@/types';
import type { TranslateFn } from './column-helpers';

export interface ApplicationDossierDraft {
  companyName: string;
  roleTitle: string;
  location: string;
  jobUrl: string;
  status: string;
  priority: ApplicationPriority;
  appliedAt: string;
  followUpAt: string;
  salaryRange: string;
  recruiterName: string;
  recruiterEmail: string;
  nextStep: string;
  cvId: string;
  coverLetterId: string;
  jobAnalysisId: string;
  notes: string;
}

export interface DossierFormErrors {
  companyName?: string;
  roleTitle?: string;
  jobUrl?: string;
  recruiterEmail?: string;
}

export const EMPTY_DOSSIER_DRAFT: ApplicationDossierDraft = {
  companyName: '',
  roleTitle: '',
  location: '',
  jobUrl: '',
  status: 'saved',
  priority: 'medium',
  appliedAt: '',
  followUpAt: '',
  salaryRange: '',
  recruiterName: '',
  recruiterEmail: '',
  nextStep: '',
  cvId: '',
  coverLetterId: '',
  jobAnalysisId: '',
  notes: '',
};

export const PRIORITY_OPTIONS: ApplicationPriority[] = ['low', 'medium', 'high'];

export interface AnalysisMatchStats {
  matched: number;
  total: number;
  pct: number;
}

export function computeAnalysisMatchStats(
  analysis?: JobAnalysis,
): AnalysisMatchStats | null {
  if (!analysis) return null;
  const reqs = analysis.analysis?.requirements ?? [];
  if (reqs.length === 0) return null;
  const evaluated = reqs.filter((r) => typeof r.matchedInProfile === 'boolean');
  if (evaluated.length === 0) return null;
  const matched = evaluated.filter((r) => r.matchedInProfile === true).length;
  const total = evaluated.length;
  return { matched, total, pct: Math.round((matched / total) * 100) };
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function mergeExtractedNotes(extracted?: ExtractedVacancy): string {
  const noteParts = [extracted?.summary?.trim(), extracted?.notes?.trim()].filter(
    (part): part is string => Boolean(part),
  );
  if (noteParts.length === 2 && noteParts[0] === noteParts[1]) {
    return noteParts[0]!;
  }
  return noteParts.join('\n\n');
}

export function buildDossierDraftFromApp(
  application: JobApplication,
): ApplicationDossierDraft {
  return {
    companyName: application.companyName,
    roleTitle: application.roleTitle,
    location: application.location ?? '',
    jobUrl: application.jobUrl ?? '',
    status: application.status,
    priority: application.priority ?? 'medium',
    appliedAt: application.appliedAt ?? '',
    followUpAt: application.followUpAt ?? '',
    salaryRange: application.salaryRange ?? '',
    recruiterName: application.recruiterName ?? '',
    recruiterEmail: application.recruiterEmail ?? '',
    nextStep: application.nextStep ?? '',
    cvId: application.cvId ?? '',
    coverLetterId: application.coverLetterId ?? '',
    jobAnalysisId: application.jobAnalysisId ?? '',
    notes: application.notes ?? '',
  };
}

export function applyExtractedVacancyToDraft(
  prev: ApplicationDossierDraft,
  extracted: ExtractedVacancy,
): ApplicationDossierDraft {
  const mergedNotes = mergeExtractedNotes(extracted);
  const nextNotes =
    mergedNotes && !prev.notes.trim()
      ? mergedNotes
      : mergedNotes && prev.notes.trim() && !prev.notes.includes(mergedNotes)
        ? `${prev.notes.trim()}\n\n${mergedNotes}`
        : prev.notes;

  return {
    ...prev,
    companyName: extracted.companyName?.trim() || prev.companyName,
    roleTitle: extracted.roleTitle?.trim() || prev.roleTitle,
    location: extracted.location?.trim() || prev.location,
    salaryRange: extracted.salaryRange?.trim() || prev.salaryRange,
    jobUrl: extracted.jobUrl?.trim() || prev.jobUrl,
    notes: nextNotes,
  };
}

export function validateDossierDraft(
  form: ApplicationDossierDraft,
  t: TranslateFn,
): DossierFormErrors {
  const errs: DossierFormErrors = {};
  if (!form.companyName.trim()) errs.companyName = t('applications.companyRequiredErr');
  if (!form.roleTitle.trim()) errs.roleTitle = t('applications.roleRequiredErr');
  if (form.jobUrl.trim() && !isSafeHttpUrl(form.jobUrl)) {
    errs.jobUrl = t('applications.urlRequiredErr');
  }
  const email = form.recruiterEmail.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errs.recruiterEmail = t('applications.emailInvalidErr');
  }
  return errs;
}

export function isDossierDraftEqual(a: ApplicationDossierDraft, b: ApplicationDossierDraft): boolean {
  return (Object.keys(EMPTY_DOSSIER_DRAFT) as Array<keyof ApplicationDossierDraft>).every((k) => a[k] === b[k]);
}

export function buildCoverLetterCreateHref(
  form: Pick<ApplicationDossierDraft, 'companyName' | 'roleTitle' | 'cvId'>,
  applicationId?: string,
): string {
  const params = new URLSearchParams();
  if (form.companyName.trim()) params.set('company', form.companyName.trim());
  if (form.roleTitle.trim()) params.set('role', form.roleTitle.trim());
  if (form.cvId) params.set('cvId', form.cvId);
  if (applicationId) params.set('applicationId', applicationId);
  const qs = params.toString();
  return qs ? `/cover-letters?${qs}` : '/cover-letters';
}

export function buildTailoredCvCreateHref(
  form: Pick<
    ApplicationDossierDraft,
    'companyName' | 'roleTitle' | 'notes' | 'jobAnalysisId'
  >,
  applicationId?: string,
): string {
  const params = new URLSearchParams({ source: 'existing' });
  if (applicationId) params.set('applicationId', applicationId);
  if (form.companyName.trim()) params.set('company', form.companyName.trim());
  if (form.roleTitle.trim()) params.set('role', form.roleTitle.trim());
  if (form.jobAnalysisId) params.set('jobAnalysisId', form.jobAnalysisId);
  const trimmedNotes = form.notes.trim().slice(0, 1500);
  if (trimmedNotes) params.set('jobDescription', trimmedNotes);
  return `/create?${params.toString()}`;
}
