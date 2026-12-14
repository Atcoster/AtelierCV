import { z } from 'zod';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { translateCvDocument } from '@/lib/ai/cv-translate';
import { cvsRepo } from '@/lib/db/repositories';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

const TranslateCvPayloadSchema = z.object({
  targetLocale: AppLocaleSchema,
  duplicate: z.boolean().default(true),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`ai:translate:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 15,
    });
    if (limited) return limited;

    const { id } = await context.params;
    const cv = cvsRepo.getById(id, user.id);
    if (!cv) return jsonError('CV not found.', 'NOT_FOUND', 404);

    const parsed = await parseJsonBody(req, TranslateCvPayloadSchema);
    if (!parsed.ok) return parsed.response;

    const { targetLocale, duplicate } = parsed.data;
    const translated = await translateCvDocument({
      cv,
      targetLocale,
      userId: user.id,
    });

    const saved = duplicate
      ? cvsRepo.create(user.id, {
          profileId: cv.profileId ?? null,
          title: translated.title,
          targetRole: translated.targetRole,
          targetCompany: cv.targetCompany,
          templateId: cv.templateId,
          profileSnapshot: translated.profileSnapshot,
          designConfig: translated.designConfig,
          atsReport: translated.atsReport,
          jobAnalysisId: cv.jobAnalysisId,
          isDemo: false,
        })
      : cvsRepo.update(id, user.id, {
          title: translated.title,
          targetRole: translated.targetRole,
          profileSnapshot: translated.profileSnapshot,
          designConfig: translated.designConfig,
          atsReport: translated.atsReport,
        });

    if (!saved) {
      return jsonError('Failed to save translated CV.', 'TRANSLATE_SAVE_FAILED', 500);
    }

    return jsonOk(
      {
        cv: saved,
        mode: translated.mode,
        providerUsed: translated.providerUsed,
      },
      duplicate ? 201 : 200,
    );
  });
}
