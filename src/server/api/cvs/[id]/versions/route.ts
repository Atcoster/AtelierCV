import { z } from 'zod';
import { cvsRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const CreateVersionSchema = z.object({
  label: z.string().trim().max(120).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const cv = cvsRepo.getById(id, user.id);
    if (!cv) return jsonError('CV not found.', 'NOT_FOUND', 404);

    const versions = cvsRepo.listVersions(id, user.id);
    return jsonOk({ versions });
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const body = await parseJsonBody(req, CreateVersionSchema);
    if (!body.ok) return body.response;

    const version = cvsRepo.createVersion(
      id,
      user.id,
      body.data.label || 'Manual Snapshot',
    );
    if (!version) return jsonError('CV not found.', 'NOT_FOUND', 404);

    return jsonOk({ version }, 201);
  });
}
