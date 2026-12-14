import { profilesRepo } from '@/lib/db/repositories';
import { detectProfileDiagnostics } from '@/lib/parsers';
import { jsonError, jsonOk, withAuth } from '@/server/route-helpers';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const record = profilesRepo.setActive(user.id, id);
    if (!record) {
      return jsonError('Profile not found.', 'NOT_FOUND', 404);
    }

    const diagnostics = detectProfileDiagnostics(record.profile);
    return jsonOk({
      record,
      profile: record.profile,
      profileId: record.id,
      label: record.label,
      diagnostics,
      profiles: profilesRepo.listByUserId(user.id),
    });
  });
}
