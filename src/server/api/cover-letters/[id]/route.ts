import { z } from 'zod';
import { CoverLetterContentSchema } from '@/types';
import { coverLettersRepo, cvsRepo, jobAnalysesRepo } from '@/lib/db/repositories';
import { normalizeCoverLetterTone } from '@/lib/ai';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const PatchCoverLetterSchema = z.object({
  cvId: z.string().nullable().optional(),
  jobAnalysisId: z.string().nullable().optional(),
  title: z.string().trim().min(1).max(160).optional(),
  recipientName: z.string().trim().max(120).optional(),
  companyName: z.string().trim().max(120).optional(),
  roleTitle: z.string().trim().max(120).optional(),
  tone: z
    .enum([
      'editorial',
      'executive',
      'technical',
      'warm-collaborative',
      'concise',
      'professional',
      'warm',
    ])
    .optional(),
  content: CoverLetterContentSchema.optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const coverLetter = coverLettersRepo.getById(id, user.id);
    if (!coverLetter) return jsonError('Cover letter not found.', 'NOT_FOUND', 404);
    return jsonOk({ coverLetter });
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const body = await parseJsonBody(req, PatchCoverLetterSchema);
    if (!body.ok) return body.response;

    if (body.data.cvId && !cvsRepo.getById(body.data.cvId, user.id)) {
      return jsonError('Referenced CV not found.', 'NOT_FOUND', 404);
    }
    if (body.data.jobAnalysisId && !jobAnalysesRepo.getById(body.data.jobAnalysisId, user.id)) {
      return jsonError('Referenced job analysis not found.', 'NOT_FOUND', 404);
    }

    const updated = coverLettersRepo.update(id, user.id, {
      ...body.data,
      tone: body.data.tone ? normalizeCoverLetterTone(body.data.tone) : undefined,
    });
    if (!updated) return jsonError('Cover letter not found.', 'NOT_FOUND', 404);
    return jsonOk({ coverLetter: updated });
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const removed = coverLettersRepo.remove(id, user.id);
    if (!removed) return jsonError('Cover letter not found.', 'NOT_FOUND', 404);
    return jsonOk({ ok: true });
  });
}
