import type {
  ApplicationPipelineColumn,
  ExtractedVacancy,
  JobApplication,
} from '@/types';
import type { TranslateFn } from './column-helpers';
import type { ApplicationDossierDraft } from './dossier-helpers';

export interface ExtractVacancyResponse {
  partial?: boolean;
  extracted?: ExtractedVacancy;
}

export async function extractVacancyUrlRequest(
  url: string,
  locale: string,
  t: TranslateFn,
): Promise<ExtractVacancyResponse> {
  const res = await fetch('/api/applications/extract-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, locale }),
  });
  const data = (await res.json().catch(() => ({}))) as ExtractVacancyResponse & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || t('applications.extractFailedFallback'));
  }
  return data;
}

export async function saveApplicationDossierRequest(
  application: JobApplication | null,
  form: ApplicationDossierDraft,
  columns: ApplicationPipelineColumn[],
  t: TranslateFn,
): Promise<JobApplication> {
  const payload = {
    companyName: form.companyName.trim(),
    roleTitle: form.roleTitle.trim(),
    location: form.location.trim(),
    jobUrl: form.jobUrl.trim() || null,
    status: form.status || columns[0]?.id || 'saved',
    priority: form.priority,
    appliedAt: form.appliedAt.trim() || null,
    followUpAt: form.followUpAt.trim() || null,
    salaryRange: form.salaryRange.trim(),
    recruiterName: form.recruiterName.trim(),
    recruiterEmail: form.recruiterEmail.trim(),
    nextStep: form.nextStep.trim(),
    cvId: form.cvId || null,
    coverLetterId: form.coverLetterId || null,
    jobAnalysisId: form.jobAnalysisId || null,
    notes: form.notes,
  };

  const url = application ? `/api/applications/${application.id}` : '/api/applications';
  const res = await fetch(url, {
    method: application ? 'PATCH' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    application?: JobApplication;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || t('applications.saveErrorFallback'));
  }
  return data.application ?? (data as unknown as JobApplication);
}
