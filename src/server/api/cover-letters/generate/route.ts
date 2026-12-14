import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import {
  coverLettersRepo,
  customCoverLetterTemplatesRepo,
  cvsRepo,
  jobAnalysesRepo,
  profilesRepo,
} from '@/lib/db/repositories';
import {
  generateCoverLetterContent,
  inferTargetFromTextOrCv,
} from '@/lib/ai/cover-letter-generator';
import { resolveCoverLetterTemplate } from '@/lib/templates/cover-letter-templates';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { getServerLocale } from '@/lib/i18n/server';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

const GenerateCoverLetterSchema = z.object({
  cvId: z.string().nullable().optional(),
  jobAnalysisId: z.string().nullable().optional(),
  templateId: z.string().trim().max(120).optional(),
  companyName: z.string().trim().max(120).optional(),
  roleTitle: z.string().trim().max(120).optional(),
  recipientName: z.string().trim().max(120).optional(),
  jobDescription: z.string().trim().max(12_000).optional(),
  tone: z
    .enum([
      'editorial',
      'executive',
      'technical',
      'warm-collaborative',
      'concise',
      'professional',
      'warm',
    ])
    .optional(),
  length: z.enum(['short', 'standard', 'detailed']).optional(),
  documentLocale: AppLocaleSchema.optional(),
  title: z.string().trim().max(160).optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  dryRun: z.boolean().optional(),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`cover-letters:generate:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 20,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, GenerateCoverLetterSchema);
    if (!body.ok) return body.response;

    const linkedCv = body.data.cvId ? cvsRepo.getById(body.data.cvId, user.id) : null;
    if (body.data.cvId && !linkedCv) {
      return jsonError('Referenced CV not found.', 'NOT_FOUND', 404);
    }
    const masterProfile = profilesRepo.getByUserId(user.id)?.profile;
    const profile =
      linkedCv?.profileSnapshot ??
      masterProfile ??
      CareerProfileSchema.parse({
        personalDetails: { fullName: user.name, email: user.email },
      });

    const jobAnalysisId = body.data.jobAnalysisId ?? linkedCv?.jobAnalysisId ?? null;
    const jobAnalysis = jobAnalysisId
      ? jobAnalysesRepo.getById(jobAnalysisId, user.id)
      : null;
    if (body.data.jobAnalysisId && !jobAnalysis) {
      return jsonError('Referenced job analysis not found.', 'NOT_FOUND', 404);
    }

    const requestedTemplateId = body.data.templateId?.trim() || undefined;
    const customTemplate = requestedTemplateId
      ? customCoverLetterTemplatesRepo.getByIdForUser(user.id, requestedTemplateId)
      : null;
    const resolvedBuiltIn = resolveCoverLetterTemplate(requestedTemplateId);
    const effectiveTemplateId = customTemplate?.id ?? resolvedBuiltIn.id;

    const effectiveLocale =
      body.data.documentLocale ??
      linkedCv?.designConfig.documentLocale ??
      (await getServerLocale());

    const inferred = inferTargetFromTextOrCv({
      jobDescription: body.data.jobDescription || jobAnalysis?.rawDescription,
      cvTargetCompany: linkedCv?.targetCompany || jobAnalysis?.companyName,
      cvTargetRole: linkedCv?.targetRole || jobAnalysis?.jobTitle,
      profileHeadline: profile.headline,
      locale: effectiveLocale,
    });

    const effectiveCompanyName =
      body.data.companyName?.trim() ||
      jobAnalysis?.companyName ||
      linkedCv?.targetCompany ||
      inferred.companyName;

    const effectiveRoleTitle =
      body.data.roleTitle?.trim() ||
      jobAnalysis?.jobTitle ||
      linkedCv?.targetRole ||
      inferred.roleTitle;

    const generated = await generateCoverLetterContent({
      profile,
      userId: user.id,
      jobAnalysis,
      companyName: effectiveCompanyName,
      roleTitle: effectiveRoleTitle,
      recipientName: body.data.recipientName,
      jobDescription: body.data.jobDescription,
      tone: body.data.tone,
      length: body.data.length,
      templateId: effectiveTemplateId,
      documentLocale: effectiveLocale,
      customTemplate: customTemplate
        ? {
            name: customTemplate.name,
            layoutStyle: customTemplate.layoutStyle,
            accentColor: customTemplate.accentColor,
            openingGuidance: customTemplate.openingGuidance,
            bodyGuidance: customTemplate.bodyGuidance,
            closingGuidance: customTemplate.closingGuidance,
            tone: customTemplate.tone,
          }
        : null,
    });

    if (!generated.content.openingParagraph && !generated.content.bodyParagraphs.length) {
      return jsonError('Could not generate cover letter content.', 'GENERATION_FAILED', 422);
    }

    const finalContent = body.data.accentColor
      ? { ...generated.content, accentColor: body.data.accentColor.toUpperCase() }
      : generated.content;

    if (body.data.dryRun) {
      return jsonOk(
        {
          draft: {
            title: body.data.title || generated.title,
            companyName: generated.companyName,
            roleTitle: generated.roleTitle,
            recipientName: generated.recipientName,
            tone: generated.tone,
            content: finalContent,
          },
          factualWarnings: generated.factualWarnings,
          evidenceUsed: generated.evidenceUsed,
          mode: generated.mode,
          providerUsed: generated.providerUsed,
        },
        200,
      );
    }

    const coverLetter = coverLettersRepo.create(user.id, {
      cvId: linkedCv?.id ?? null,
      jobAnalysisId: jobAnalysis?.id ?? null,
      title: body.data.title || generated.title,
      recipientName: generated.recipientName,
      companyName: generated.companyName,
      roleTitle: generated.roleTitle,
      tone: generated.tone,
      content: finalContent,
    });

    return jsonOk(
      {
        coverLetter,
        factualWarnings: generated.factualWarnings,
        evidenceUsed: generated.evidenceUsed,
        mode: generated.mode,
        providerUsed: generated.providerUsed,
      },
      201,
    );
  });
}
