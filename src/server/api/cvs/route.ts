import { z } from 'zod';
import {
  CareerProfileSchema,
  CVDesignConfigSchema,
} from '@/types';
import { cvsRepo, jobAnalysesRepo, profilesRepo, settingsRepo } from '@/lib/db/repositories';
import { evaluateAtsCompatibility } from '@/lib/ats';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const CreateCvSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  targetRole: z.string().trim().max(120).optional(),
  targetCompany: z.string().trim().max(120).optional(),
  templateId: z.string().trim().min(1).max(80).default('editorial-classic'),
  profileSnapshot: CareerProfileSchema.optional(),
  designConfig: CVDesignConfigSchema.optional(),
  jobAnalysisId: z.string().nullable().optional(),
});

export async function GET() {
  return withAuth((user) => {
    const cvs = cvsRepo.listByUser(user.id);
    return jsonOk({ cvs });
  });
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const body = await parseJsonBody(req, CreateCvSchema);
    if (!body.ok) return body.response;

    if (body.data.jobAnalysisId) {
      const ownedAnalysis = jobAnalysesRepo.getById(body.data.jobAnalysisId, user.id);
      if (!ownedAnalysis) {
        return jsonError('Referenced job analysis not found.', 'NOT_FOUND', 404);
      }
    }

    const activeProfileRecord = profilesRepo.getByUserId(user.id);
    const existingProfile = activeProfileRecord?.profile;
    const profileSnapshot =
      body.data.profileSnapshot ??
      existingProfile ??
      CareerProfileSchema.parse({
        personalDetails: { fullName: user.name, email: user.email },
      });

    const settings = settingsRepo.getOrCreate(user.id);
    const defaultPaper =
      settings.defaultPaperSize === 'Letter'
        ? { format: 'Letter' as const, widthMm: 215.9, heightMm: 279.4 }
        : { format: 'A4' as const, widthMm: 210, heightMm: 297 };

    const designConfig =
      body.data.designConfig ??
      CVDesignConfigSchema.parse({
        templateId: body.data.templateId,
        paperSize: defaultPaper,
      });

    const { report } = evaluateAtsCompatibility({
      profile: profileSnapshot,
      designConfig,
      targetRole: body.data.targetRole,
    });

    const cv = cvsRepo.create(user.id, {
      profileId: activeProfileRecord?.id ?? null,
      title:
        body.data.title ||
        `${profileSnapshot.personalDetails.fullName || user.name} — CV`,
      targetRole: body.data.targetRole ?? profileSnapshot.headline ?? '',
      targetCompany: body.data.targetCompany ?? '',
      templateId: body.data.templateId,
      profileSnapshot,
      designConfig,
      atsReport: report,
      jobAnalysisId: body.data.jobAnalysisId ?? null,
    });

    cvsRepo.createVersion(cv.id, user.id, 'Initial Draft');

    return jsonOk({ cv }, 201);
  });
}
