import { z } from 'zod';
import { CoverLetterContentSchema } from '@/types';
import { coverLettersRepo, cvsRepo, jobAnalysesRepo } from '@/lib/db/repositories';
import { normalizeCoverLetterTone } from '@/lib/ai';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const ToneInputSchema = z.enum([
  'editorial',
  'executive',
  'technical',
  'warm-collaborative',
  'concise',
  'professional',
  'warm',
]);

const CreateCoverLetterSchema = z.object({
  cvId: z.string().nullable().optional(),
  jobAnalysisId: z.string().nullable().optional(),
  title: z.string().trim().min(1).max(160),
  recipientName: z.string().trim().max(120).optional(),
  companyName: z.string().trim().max(120).optional(),
  roleTitle: z.string().trim().max(120).optional(),
  tone: ToneInputSchema.optional(),
  content: CoverLetterContentSchema,
});

export async function GET() {
  return withAuth((user) => {
    const coverLetters = coverLettersRepo.listByUser(user.id);
    return jsonOk({ coverLetters });
  });
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const body = await parseJsonBody(req, CreateCoverLetterSchema);
    if (!body.ok) return body.response;

    if (body.data.cvId && !cvsRepo.getById(body.data.cvId, user.id)) {
      return jsonError('Referenced CV not found.', 'NOT_FOUND', 404);
    }
    if (body.data.jobAnalysisId && !jobAnalysesRepo.getById(body.data.jobAnalysisId, user.id)) {
      return jsonError('Referenced job analysis not found.', 'NOT_FOUND', 404);
    }

    const coverLetter = coverLettersRepo.create(user.id, {
      ...body.data,
      tone: normalizeCoverLetterTone(body.data.tone),
    });

    return jsonOk({ coverLetter }, 201);
  });
}
