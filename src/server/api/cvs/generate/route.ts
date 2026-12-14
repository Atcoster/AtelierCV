import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import {
  customCvTemplatesRepo,
  cvsRepo,
  jobAnalysesRepo,
  profilesRepo,
  settingsRepo,
} from '@/lib/db/repositories';
import { generateSmartTailoredCV } from '@/lib/ai';
import { evaluateAtsCompatibility } from '@/lib/ats';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

const GenerateCvSchema = z.object({
  profile: CareerProfileSchema.optional(),
  jobAnalysisId: z.string().nullable().optional(),
  templateId: z.string().optional(),
  preserveCustomDesign: z.boolean().optional(),
  documentLocale: z.enum(['en', 'es', 'nl', 'de', 'fr']).optional(),
  style: z
    .enum(['professional', 'modern', 'executive', 'creative', 'minimalist'])
    .optional(),
  title: z.string().optional(),
  useCompanyDesign: z.boolean().optional(),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`cvs:generate:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 20,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, GenerateCvSchema);
    if (!body.ok) return body.response;

    const activeProfileRecord = profilesRepo.getByUserId(user.id);
    const storedProfile = activeProfileRecord?.profile;
    const profile = body.data.profile ?? storedProfile;
    if (!profile) {
      return jsonError(
        'No Career Profile found. Please create or import your profile first.',
        'PROFILE_REQUIRED',
        400,
      );
    }

    const jobAnalysis = body.data.jobAnalysisId
      ? jobAnalysesRepo.getById(body.data.jobAnalysisId, user.id)
      : null;
    if (body.data.jobAnalysisId && !jobAnalysis) {
      return jsonError('Referenced job analysis not found.', 'NOT_FOUND', 404);
    }

    const settings = settingsRepo.getOrCreate(user.id);
    const requestedTemplateId = body.data.templateId?.trim() || undefined;
    const customTemplate = requestedTemplateId
      ? customCvTemplatesRepo.getByIdForUser(user.id, requestedTemplateId)
      : null;

    const generated = await generateSmartTailoredCV({
      userId: user.id,
      profile,
      jobAnalysis,
      companyIntel: jobAnalysis?.companyIntel ?? null,
      designRecommendation: jobAnalysis?.designRecommendation ?? null,
      templateId: customTemplate ? customTemplate.id : requestedTemplateId,
      customDesignConfig: customTemplate?.designConfig ?? null,
      preserveCustomDesign: body.data.preserveCustomDesign,
      documentLocale: body.data.documentLocale,
      style: body.data.style,
      title: body.data.title,
      useCompanyDesign: body.data.useCompanyDesign,
      defaultPaperSize: settings.defaultPaperSize,
    });

    const { report } = evaluateAtsCompatibility({
      profile: generated.profileSnapshot,
      designConfig: generated.designConfig,
      jobAnalysis,
      targetRole: generated.targetRole,
    });

    const cv = cvsRepo.create(user.id, {
      profileId: activeProfileRecord?.id ?? null,
      title: generated.title,
      targetRole: generated.targetRole,
      targetCompany: generated.targetCompany,
      templateId: generated.templateId,
      profileSnapshot: generated.profileSnapshot,
      designConfig: generated.designConfig,
      atsReport: report,
      jobAnalysisId: jobAnalysis?.id ?? null,
    });

    cvsRepo.createVersion(
      cv.id,
      user.id,
      jobAnalysis ? `Tailored for ${jobAnalysis.companyName}` : 'Generated Studio Draft',
    );

    return jsonOk(
      {
        cv,
        factualWarnings: generated.factualWarnings,
        mode: generated.mode,
        providerUsed: generated.providerUsed,
      },
      201,
    );
  });
}
