import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { generateLinkedInOptimization } from '@/lib/ai';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';
import { resolveToolsContext, ToolIdSchema, ToolToneSchema } from '../context-resolver';

const LinkedInToolSchema = z.object({
  targetRole: z.string().trim().max(120).optional(),
  tone: ToolToneSchema.optional(),
  profileId: ToolIdSchema.optional(),
  locale: AppLocaleSchema.optional(),
  profile: CareerProfileSchema.optional(),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`tools:linkedin:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 25,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, LinkedInToolSchema);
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

    const result = await generateLinkedInOptimization({
      profile,
      targetRole: body.data.targetRole,
      tone: body.data.tone,
      locale: ctx.locale,
      userId: user.id,
    });

    return jsonOk({ ...result, profileId: ctx.profileId });
  });
}
