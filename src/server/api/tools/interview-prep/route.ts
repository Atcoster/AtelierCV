import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { jobAnalysesRepo } from '@/lib/db/repositories';
import { generateInterviewPrep } from '@/lib/ai';
import { enforceRateLimit, jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';
import { resolveToolsContext, ToolIdSchema, ToolToneSchema } from '../context-resolver';

const InterviewPrepSchema = z.object({
  cvId: ToolIdSchema.optional(),
  jobAnalysisId: ToolIdSchema.optional(),
  applicationId: ToolIdSchema.optional(),
  jobDescription: z.string().trim().max(20_000).optional(),
  targetRole: z.string().trim().max(120).optional(),
  companyName: z.string().trim().max(120).optional(),
  tone: ToolToneSchema.optional(),
  profileId: ToolIdSchema.optional(),
  locale: AppLocaleSchema.optional(),
  profile: CareerProfileSchema.optional(),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`tools:interview:${user.id}`, { windowMs: 60_000, maxRequests: 25 });
    if (limited) return limited;

    const body = await parseJsonBody(req, InterviewPrepSchema);
    if (!body.ok) return body.response;

    const ctx = await resolveToolsContext(user.id, {
      profileId: body.data.profileId,
      cvId: body.data.cvId,
      jobAnalysisId: body.data.jobAnalysisId,
      applicationId: body.data.applicationId,
      locale: body.data.locale,
    });
    if (!ctx.ok) return ctx.response;

    const profile = body.data.profile ?? ctx.profile;
    if (!profile) return jsonError('Career Profile not found.', 'PROFILE_REQUIRED', 400);

    const linkedAnalysisId = ctx.cv?.jobAnalysisId ?? ctx.application?.jobAnalysisId;
    const analysis =
      ctx.jobAnalysis ??
      (linkedAnalysisId ? jobAnalysesRepo.getById(linkedAnalysisId, user.id) : null);

    const result = await generateInterviewPrep({
      profile,
      jobDescription: body.data.jobDescription || analysis?.rawDescription,
      targetRole: body.data.targetRole || analysis?.jobTitle || ctx.cv?.targetRole || ctx.application?.roleTitle,
      companyName: body.data.companyName || analysis?.companyName || ctx.cv?.targetCompany || ctx.application?.companyName,
      tone: body.data.tone,
      locale: ctx.locale,
      userId: user.id,
    });

    return jsonOk({ ...result, profileId: ctx.profileId });
  });
}
