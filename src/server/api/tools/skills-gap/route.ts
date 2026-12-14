import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { analyzeSkillsGap } from '@/lib/ai';
import { enforceRateLimit, jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';
import { resolveToolsContext, ToolIdSchema } from '../context-resolver';

const JD_MIN_MSG = 'Please enter a job description (at least 20 characters).';

const SkillsGapSchema = z
  .object({
    jobAnalysisId: ToolIdSchema.optional(),
    jobDescription: z.string().trim().max(20_000).optional(),
    targetRole: z.string().trim().max(120).optional(),
    profileId: ToolIdSchema.optional(),
    locale: AppLocaleSchema.optional(),
    profile: CareerProfileSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.jobAnalysisId && (!data.jobDescription || data.jobDescription.length < 20)) {
      ctx.addIssue({ code: 'custom', path: ['jobDescription'], message: JD_MIN_MSG });
    }
  });

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`tools:skills-gap:${user.id}`, { windowMs: 60_000, maxRequests: 25 });
    if (limited) return limited;

    const body = await parseJsonBody(req, SkillsGapSchema);
    if (!body.ok) return body.response;

    const ctx = await resolveToolsContext(user.id, {
      profileId: body.data.profileId,
      jobAnalysisId: body.data.jobAnalysisId,
      locale: body.data.locale,
    });
    if (!ctx.ok) return ctx.response;

    const profile = body.data.profile ?? ctx.profile;
    if (!profile) return jsonError('Career Profile not found.', 'PROFILE_REQUIRED', 400);

    const jobDescription = (body.data.jobDescription || ctx.jobAnalysis?.rawDescription || '').trim();
    if (jobDescription.length < 20) return jsonError(JD_MIN_MSG, 'VALIDATION_ERROR', 400);

    const result = await analyzeSkillsGap({
      profile,
      jobDescription,
      targetRole: body.data.targetRole || ctx.jobAnalysis?.jobTitle,
      locale: ctx.locale,
    });

    return jsonOk({ ...result, profileId: ctx.profileId });
  });
}
