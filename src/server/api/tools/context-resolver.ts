import { z } from 'zod';
import type { AppLocale } from '@/lib/i18n/locales';
import { getServerLocale } from '@/lib/i18n/server';
import {
  applicationsRepo,
  cvsRepo,
  jobAnalysesRepo,
  profilesRepo,
} from '@/lib/db/repositories';
import { jsonError } from '@/server/route-helpers';
import type { CareerProfile, CVDocument, JobAnalysis, JobApplication } from '@/types';

export const ToolIdSchema = z.string().trim().min(1).max(128);
export const ToolToneSchema = z.enum(['balanced', 'executive', 'direct']);

export interface ResolveToolsContextOptions {
  profileId?: string;
  cvId?: string;
  jobAnalysisId?: string;
  applicationId?: string;
  locale?: AppLocale;
}

export type ResolveToolsContextResult =
  | {
      ok: true;
      profile: CareerProfile | null;
      profileId: string | null;
      cv: CVDocument | null;
      jobAnalysis: JobAnalysis | null;
      application: JobApplication | null;
      locale: AppLocale;
    }
  | { ok: false; response: Response };

/** Resolves tenant-scoped Career Tools inputs (profile, CV, job analysis, application, locale). */
export async function resolveToolsContext(
  userId: string,
  opts: ResolveToolsContextOptions,
): Promise<ResolveToolsContextResult> {
  const explicitProfile = opts.profileId
    ? profilesRepo.getById(userId, opts.profileId)
    : null;
  if (opts.profileId && !explicitProfile) {
    return { ok: false, response: jsonError('Career profile not found.', 'NOT_FOUND', 404) };
  }

  const cv = opts.cvId ? cvsRepo.getById(opts.cvId, userId) : null;
  if (opts.cvId && !cv) {
    return { ok: false, response: jsonError('Selected CV not found.', 'NOT_FOUND', 404) };
  }

  const jobAnalysis = opts.jobAnalysisId
    ? jobAnalysesRepo.getById(opts.jobAnalysisId, userId)
    : null;
  if (opts.jobAnalysisId && !jobAnalysis) {
    return {
      ok: false,
      response: jsonError('Selected job analysis not found.', 'NOT_FOUND', 404),
    };
  }

  const application = opts.applicationId
    ? applicationsRepo.getById(opts.applicationId, userId)
    : null;
  if (opts.applicationId && !application) {
    return {
      ok: false,
      response: jsonError('Selected application not found.', 'NOT_FOUND', 404),
    };
  }

  const profileRecord = explicitProfile ?? profilesRepo.getByUserId(userId);
  const locale = opts.locale ?? cv?.designConfig.documentLocale ?? (await getServerLocale());

  return {
    ok: true,
    profile: cv?.profileSnapshot ?? profileRecord?.profile ?? null,
    profileId: explicitProfile?.id ?? cv?.profileId ?? profileRecord?.id ?? null,
    cv,
    jobAnalysis,
    application,
    locale,
  };
}
