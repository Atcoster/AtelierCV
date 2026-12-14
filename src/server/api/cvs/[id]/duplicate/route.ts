import { cvsRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, withAuth } from '@/server/route-helpers';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const source = cvsRepo.getById(id, user.id);
    if (!source) return jsonError('CV not found.', 'NOT_FOUND', 404);

    const duplicated = cvsRepo.create(user.id, {
      title: `${source.title} (Copy)`,
      targetRole: source.targetRole,
      targetCompany: source.targetCompany,
      templateId: source.templateId,
      profileSnapshot: source.profileSnapshot,
      designConfig: source.designConfig,
      atsReport: source.atsReport,
      jobAnalysisId: source.jobAnalysisId,
      isDemo: false,
    });

    cvsRepo.createVersion(duplicated.id, user.id, `Duplicated from ${source.title}`);
    return jsonOk({ cv: duplicated }, 201);
  });
}
