import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { runEditorAssistant } from '@/lib/ai';
import { coverLettersRepo, cvsRepo, profilesRepo } from '@/lib/db/repositories';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

const AssistActionSchema = z.enum(['make_impactful', 'make_shorter', 'improve_summary']);

const CoverLetterAssistSchema = z.object({
  action: AssistActionSchema,
  paragraphText: z.string().trim().min(10).max(4000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`ai:cover-letter:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 30,
    });
    if (limited) return limited;

    const { id } = await context.params;
    const letter = coverLettersRepo.getById(id, user.id);
    if (!letter) return jsonError('Cover letter not found.', 'NOT_FOUND', 404);

    const parsed = await parseJsonBody(req, CoverLetterAssistSchema);
    if (!parsed.ok) return parsed.response;

    const linkedCv = letter.cvId ? cvsRepo.getById(letter.cvId, user.id) : null;
    const masterProfile = profilesRepo.getByUserId(user.id)?.profile;
    const profile =
      linkedCv?.profileSnapshot ??
      masterProfile ??
      CareerProfileSchema.parse({
        personalDetails: { fullName: user.name, email: user.email },
      });

    const result = await runEditorAssistant({
      action: parsed.data.action,
      profile,
      userId: user.id,
      section: 'coverLetter',
      inputText: parsed.data.paragraphText,
      targetRole: letter.roleTitle || undefined,
      targetCompany: letter.companyName || undefined,
      documentLocale: letter.content.documentLocale,
    });

    return jsonOk({
      suggestions: result.suggestions,
      mode: result.mode,
      providerUsed: result.providerUsed,
    });
  });
}
