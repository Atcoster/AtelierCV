import { z } from 'zod';
import { cvsRepo, jobAnalysesRepo } from '@/lib/db/repositories';
import { evaluateAtsCompatibility } from '@/lib/ats';
import { analyzeVacancy } from '@/lib/intelligence';
import { enforceRateLimit, jsonError, jsonOk, withAuth } from '@/server/route-helpers';

const AtsRequestSchema = z.object({
  jobAnalysisId: z.string().nullable().optional(),
  jobDescription: z.string().optional(),
  targetRole: z.string().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`ats:cv:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 30,
    });
    if (limited) return limited;

    const { id } = await context.params;
    const cv = cvsRepo.getById(id, user.id);
    if (!cv) return jsonError('CV not found.', 'NOT_FOUND', 404);

    let input: z.infer<typeof AtsRequestSchema> = {};
    try {
      const raw = await req.text();
      if (raw.trim()) {
        const parsed = AtsRequestSchema.safeParse(JSON.parse(raw));
        if (!parsed.success) {
          return jsonError('Invalid ATS request payload.', 'VALIDATION_ERROR', 400);
        }
        input = parsed.data;
      }
    } catch {
      return jsonError('Invalid JSON payload.', 'INVALID_JSON', 400);
    }

    const analysisId = input.jobAnalysisId !== undefined ? input.jobAnalysisId : cv.jobAnalysisId;
    let jobAnalysis = analysisId ? jobAnalysesRepo.getById(analysisId, user.id) : null;
    if (input.jobAnalysisId && !jobAnalysis) {
      return jsonError('Referenced job analysis not found.', 'NOT_FOUND', 404);
    }

    if (!jobAnalysis && input.jobDescription?.trim()) {
      const tempVacancy = await analyzeVacancy({
        jobDescription: input.jobDescription,
        jobTitle: input.targetRole || cv.targetRole,
        companyName: cv.targetCompany,
        profile: cv.profileSnapshot,
      });
      jobAnalysis = {
        id: 'adhoc',
        userId: user.id,
        jobTitle: tempVacancy.jobTitle,
        companyName: tempVacancy.companyName,
        sourceUrl: null,
        rawDescription: tempVacancy.rawDescription,
        analysis: tempVacancy.analysis,
        companyIntel: null,
        designRecommendation: null,
        isDemo: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const { report, requirementMatrix } = evaluateAtsCompatibility({
      profile: cv.profileSnapshot,
      designConfig: cv.designConfig,
      jobAnalysis,
      targetRole: input.targetRole || cv.targetRole,
    });

    cvsRepo.update(cv.id, user.id, { atsReport: report });

    return jsonOk({ report, requirementMatrix });
  });
}
