import { z } from 'zod';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { generateOutreachKit } from '@/lib/ai';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';
import { resolveToolsContext, ToolIdSchema, ToolToneSchema } from '../context-resolver';

const OutreachToolSchema = z.object({
  scenario: z.enum(['recruiter-outreach', 'interview-followup', 'offer-negotiation']),
  tone: ToolToneSchema.optional(),
  applicationId: ToolIdSchema.optional(),
  jobAnalysisId: ToolIdSchema.optional(),
  profileId: ToolIdSchema.optional(),
  locale: AppLocaleSchema.optional(),
  companyName: z.string().trim().max(120).optional(),
  targetRole: z.string().trim().max(120).optional(),
  recipientName: z.string().trim().max(120).optional(),
  currentOffer: z.string().trim().max(80).optional(),
  targetComp: z.string().trim().max(80).optional(),
  contextNotes: z.string().trim().max(1500).optional(),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`tools:outreach:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 25,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, OutreachToolSchema);
    if (!body.ok) return body.response;

    const ctx = await resolveToolsContext(user.id, {
      profileId: body.data.profileId,
      jobAnalysisId: body.data.jobAnalysisId,
      applicationId: body.data.applicationId,
      locale: body.data.locale,
    });
    if (!ctx.ok) return ctx.response;

    if (!ctx.profile) {
      return jsonError('Career Profile not found.', 'PROFILE_REQUIRED', 400);
    }

    // Only fall back to non-sensitive application metadata (never notes or recruiterEmail).
    const companyName =
      body.data.companyName || ctx.application?.companyName || ctx.jobAnalysis?.companyName;
    const targetRole =
      body.data.targetRole || ctx.application?.roleTitle || ctx.jobAnalysis?.jobTitle;

    const result = await generateOutreachKit({
      profile: ctx.profile,
      scenario: body.data.scenario,
      companyName,
      targetRole,
      recipientName: body.data.recipientName,
      currentOffer: body.data.currentOffer,
      targetComp: body.data.targetComp,
      contextNotes: body.data.contextNotes,
      tone: body.data.tone,
      locale: ctx.locale,
      userId: user.id,
    });

    return jsonOk({ ...result, profileId: ctx.profileId });
  });
}
