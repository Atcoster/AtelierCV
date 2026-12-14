import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { profilesRepo } from '@/lib/db/repositories';
import { detectProfileDiagnostics } from '@/lib/parsers';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const PatchProfileSchema = z
  .object({
    label: z.string().trim().max(120).optional(),
    profile: CareerProfileSchema.optional(),
  })
  .refine((val) => val.label !== undefined || val.profile !== undefined, {
    message: 'Provide at least label or profile.',
  });

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const body = await parseJsonBody(req, PatchProfileSchema);
    if (!body.ok) return body.response;

    const existing = profilesRepo.getById(user.id, id);
    if (!existing) {
      return jsonError('Profile not found.', 'NOT_FOUND', 404);
    }

    const record =
      body.data.profile !== undefined
        ? profilesRepo.upsert(
            user.id,
            {
              ...body.data.profile,
              diagnostics: detectProfileDiagnostics(body.data.profile),
            },
            { profileId: id, label: body.data.label },
          )
        : profilesRepo.rename(user.id, id, body.data.label ?? existing.label);

    if (!record) {
      return jsonError('Profile not found.', 'NOT_FOUND', 404);
    }

    return jsonOk({
      record,
      profiles: profilesRepo.listByUserId(user.id),
    });
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const result = profilesRepo.deleteById(user.id, id);

    if (!result.deleted) {
      if (result.reason === 'last_profile') {
        return jsonError(
          'Cannot delete your last remaining career profile.',
          'LAST_PROFILE',
          400,
        );
      }
      return jsonError('Profile not found.', 'NOT_FOUND', 404);
    }

    return jsonOk({
      deleted: true,
      activeProfileId: result.activeProfile?.id ?? null,
      profiles: profilesRepo.listByUserId(user.id),
    });
  });
}
