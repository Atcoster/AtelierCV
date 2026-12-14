import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { profilesRepo } from '@/lib/db/repositories';
import { detectProfileDiagnostics } from '@/lib/parsers';
import { jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const CreateProfileSchema = z.object({
  label: z.string().trim().max(120).optional(),
  profile: CareerProfileSchema.optional(),
  activate: z.boolean().optional(),
});

export async function GET() {
  return withAuth((user) => {
    let active = profilesRepo.getByUserId(user.id);
    if (!active) {
      active = profilesRepo.upsert(
        user.id,
        CareerProfileSchema.parse({
          personalDetails: {
            fullName: user.name,
            email: user.email,
          },
        }),
      );
    }

    return jsonOk({
      profiles: profilesRepo.listByUserId(user.id),
      activeProfileId: active.id,
    });
  });
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const body = await parseJsonBody(req, CreateProfileSchema);
    if (!body.ok) return body.response;

    const baseProfile = body.data.profile
      ? {
          ...body.data.profile,
          diagnostics: detectProfileDiagnostics(body.data.profile),
        }
      : undefined;

    const record = profilesRepo.create(user.id, {
      label: body.data.label,
      profile: baseProfile,
      activate: body.data.activate,
    });
    const diagnostics = detectProfileDiagnostics(record.profile);

    return jsonOk(
      {
        record,
        profile: record.profile,
        profileId: record.id,
        label: record.label,
        diagnostics,
        profiles: profilesRepo.listByUserId(user.id),
      },
      201,
    );
  });
}
