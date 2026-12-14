import { customCoverLetterTemplatesRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, withAuth } from '@/server/route-helpers';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const trimmedId = id.trim();
    if (!trimmedId || trimmedId.length > 120) {
      return jsonError('Invalid template ID.', 'VALIDATION_ERROR', 400);
    }

    const deleted = customCoverLetterTemplatesRepo.deleteForUser(user.id, trimmedId);
    if (!deleted) {
      return jsonError('Custom cover letter template not found.', 'NOT_FOUND', 404);
    }

    return jsonOk({ ok: true });
  });
}
