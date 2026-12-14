import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { jobAnalysesRepo } from '@/lib/db/repositories';
import { auditCvQuality } from '@/lib/ai';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';
import { resolveToolsContext, ToolIdSchema } from '../context-resolver';

const QualityCheckSchema = z.object({
  cvId: ToolIdSchema.optional(),
  jobAnalysisId: ToolIdSchema.optional(),
  targetRole: z.string().trim().max(120).optional(),
  profileId: ToolIdSchema.optional(),
  locale: AppLocaleSchema.optional(),
  profile: CareerProfileSchema.optional(),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`tools:quality:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 30,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, QualityCheckSchema);
    if (!body.ok) return body.response;

    const ctx = await resolveToolsContext(user.id, {
      profileId: body.data.profileId,
      cvId: body.data.cvId,
      jobAnalysisId: body.data.jobAnalysisId,
      locale: body.data.locale,
    });
    if (!ctx.ok) return ctx.response;

    const profile = body.data.profile ?? ctx.profile;
    if (!profile) {
      return jsonError('Career Profile not found.', 'PROFILE_REQUIRED', 400);
    }

    const jobAnalysis =
      ctx.jobAnalysis ??
      (ctx.cv?.jobAnalysisId && !body.data.jobAnalysisId
        ? jobAnalysesRepo.getById(ctx.cv.jobAnalysisId, user.id)
        : null);

    const audit = auditCvQuality(profile, ctx.cv?.designConfig, {
      jobAnalysis,
      targetRole: body.data.targetRole ?? (ctx.cv?.targetRole || jobAnalysis?.jobTitle || undefined),
      locale: ctx.locale,
    });

    return jsonOk({ ...audit, profileId: ctx.profileId });
  });
}
