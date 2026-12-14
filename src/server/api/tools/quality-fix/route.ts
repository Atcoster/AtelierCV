import { z } from 'zod';
import { CareerProfileSchema, CVDesignConfigSchema } from '@/types';
import { runCvQualityFix } from '@/lib/ai';
import { evaluateAtsCompatibility } from '@/lib/ats';
import { cvsRepo, jobAnalysesRepo, profilesRepo } from '@/lib/db/repositories';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { enforceRateLimit, jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';
import { resolveToolsContext, ToolIdSchema } from '../context-resolver';

const InlineFixSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('contact'),
    phone: z.string().trim().max(60).optional(),
    email: z.string().trim().max(160).optional(),
    location: z.string().trim().max(160).optional(),
    linkedin: z.string().trim().max(300).optional(),
    website: z.string().trim().max(300).optional(),
    github: z.string().trim().max(300).optional(),
  }),
  z.object({
    kind: z.literal('update-bullet'),
    workId: z.string().trim().min(1).max(128),
    bulletIndex: z.number().int().min(0).max(50),
    text: z.string().trim().min(3).max(600),
  }),
  z.object({
    kind: z.literal('add-achievement'),
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().min(2).max(600),
    metric: z.string().trim().max(80).optional(),
  }),
  z.object({
    kind: z.literal('add-skills'),
    skills: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
  }),
  z.object({
    kind: z.literal('restore'),
    previousProfile: CareerProfileSchema,
    previousDesignConfig: CVDesignConfigSchema.optional(),
  }),
]);

const QualityFixRequestSchema = z.object({
  cvId: ToolIdSchema.optional(),
  jobAnalysisId: ToolIdSchema.optional(),
  targetRole: z.string().trim().max(120).optional(),
  profileId: ToolIdSchema.optional(),
  locale: AppLocaleSchema.optional(),
  syncProfile: z.boolean().optional(),
  checkIds: z.union([z.literal('all-safe'), z.array(z.string().trim().min(1).max(80)).min(1).max(30)]).optional(),
  inlineFix: InlineFixSchema.optional(),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`tools:quality-fix:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 30,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, QualityFixRequestSchema);
    if (!body.ok) return body.response;

    const ctx = await resolveToolsContext(user.id, {
      profileId: body.data.profileId,
      cvId: body.data.cvId,
      jobAnalysisId: body.data.jobAnalysisId,
      locale: body.data.locale,
    });
    if (!ctx.ok) return ctx.response;

    if (!ctx.profile) {
      return jsonError('Career Profile not found.', 'PROFILE_REQUIRED', 400);
    }

    const jobAnalysis =
      ctx.jobAnalysis ??
      (ctx.cv?.jobAnalysisId && !body.data.jobAnalysisId
        ? jobAnalysesRepo.getById(ctx.cv.jobAnalysisId, user.id)
        : null);

    const resolvedTargetRole =
      body.data.targetRole ?? (ctx.cv?.targetRole || jobAnalysis?.jobTitle || undefined);

    const result = await runCvQualityFix({
      profile: ctx.profile,
      designConfig: ctx.cv?.designConfig,
      jobAnalysis,
      targetRole: resolvedTargetRole,
      locale: ctx.locale,
      checkIds: body.data.checkIds,
      inlineFix: body.data.inlineFix,
      userId: user.id,
    });

    let savedProfileId = ctx.profileId;
    let completenessScore: number | undefined;
    let syncedProfile = false;
    let nextAtsScore: number | undefined;

    if (ctx.cv) {
      const atsOutput = evaluateAtsCompatibility({
        profile: result.updatedProfile,
        designConfig: result.updatedDesignConfig,
        jobAnalysis,
        targetRole: resolvedTargetRole,
      });
      nextAtsScore = atsOutput.report.score;
      cvsRepo.update(ctx.cv.id, user.id, {
        profileSnapshot: result.updatedProfile,
        designConfig: result.updatedDesignConfig,
        atsReport: atsOutput.report,
      });
      if (body.data.syncProfile && ctx.profileId) {
        const up = profilesRepo.upsert(user.id, result.updatedProfile, { profileId: ctx.profileId });
        savedProfileId = up.id;
        completenessScore = up.completenessScore;
        syncedProfile = true;
      }
    } else {
      const up = profilesRepo.upsert(user.id, result.updatedProfile, { profileId: ctx.profileId ?? undefined });
      savedProfileId = up.id;
      completenessScore = up.completenessScore;
      syncedProfile = true;
    }

    return jsonOk({
      ...result,
      cvId: ctx.cv?.id ?? null,
      profileId: savedProfileId,
      completenessScore,
      syncedProfile,
      atsScore: nextAtsScore,
    });
  });
}
