import { cvsRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, withAuth } from '@/server/route-helpers';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string; versionId: string }> },
) {
  return withAuth(async (user) => {
    const { id, versionId } = await context.params;
    const restored = cvsRepo.restoreVersion(id, versionId, user.id);
    if (!restored) {
      return jsonError('CV or version snapshot not found.', 'NOT_FOUND', 404);
    }
    return jsonOk({ cv: restored });
  });
}
