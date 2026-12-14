import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { generateProfessionalBios } from '@/lib/ai';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';
import { resolveToolsContext, ToolIdSchema, ToolToneSchema } from '../context-resolver';

const BioToolSchema = z.object({
  context: z.string().trim().max(300).optional(),
  perspective: z.enum(['third', 'first']).optional(),
  tone: ToolToneSchema.optional(),
  profileId: ToolIdSchema.optional(),
  locale: AppLocaleSchema.optional(),
  profile: CareerProfileSchema.optional(),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`tools:bio:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 25,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, BioToolSchema);
    if (!body.ok) return body.response;

    const ctx = await resolveToolsContext(user.id, {
      profileId: body.data.profileId,
      locale: body.data.locale,
    });
    if (!ctx.ok) return ctx.response;

    const profile = body.data.profile ?? ctx.profile;
    if (!profile) {
      return jsonError('Career Profile not found.', 'PROFILE_REQUIRED', 400);
    }

    const result = await generateProfessionalBios({
      profile,
      context: body.data.context,
      perspective: body.data.perspective,
      tone: body.data.tone,
      locale: ctx.locale,
      userId: user.id,
    });

    return jsonOk({ ...result, profileId: ctx.profileId });
  });
}
