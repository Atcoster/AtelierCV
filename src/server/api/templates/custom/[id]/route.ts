import { customCvTemplatesRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, withAuth } from '@/server/route-helpers';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const cleanId = id?.trim();
    if (!cleanId || cleanId.length > 120) {
      return jsonError('Invalid template ID.', 'VALIDATION_ERROR', 400);
    }

    const deleted = customCvTemplatesRepo.deleteForUser(user.id, cleanId);
    if (!deleted) {
      return jsonError('Custom template not found.', 'NOT_FOUND', 404);
    }

    return jsonOk({ deleted: true, id: cleanId });
  });
}
