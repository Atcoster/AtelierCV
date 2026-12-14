import { z } from 'zod';
import { ApplicationPrioritySchema, ApplicationStatusSchema } from '@/types';
import {
  applicationsRepo,
  coverLettersRepo,
  cvsRepo,
  jobAnalysesRepo,
} from '@/lib/db/repositories';
import { sanitizeSafeUrl } from '@/lib/security';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const PatchApplicationSchema = z.object({
  cvId: z.string().nullable().optional(),
  coverLetterId: z.string().nullable().optional(),
  jobAnalysisId: z.string().nullable().optional(),
  companyName: z.string().trim().min(1).max(120).optional(),
  roleTitle: z.string().trim().min(1).max(120).optional(),
  location: z.string().trim().max(120).optional(),
  jobUrl: z.string().nullable().optional(),
  status: ApplicationStatusSchema.optional(),
  appliedAt: z.string().nullable().optional(),
  followUpAt: z.string().nullable().optional(),
  salaryRange: z.string().trim().max(80).optional(),
  notes: z.string().max(4000).optional(),
  recruiterName: z.string().trim().max(120).optional(),
  recruiterEmail: z.string().trim().max(160).optional(),
  nextStep: z.string().trim().max(240).optional(),
  priority: ApplicationPrioritySchema.optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const application = applicationsRepo.getById(id, user.id);
    if (!application) return jsonError('Application not found.', 'NOT_FOUND', 404);
    return jsonOk({ application });
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const body = await parseJsonBody(req, PatchApplicationSchema);
    if (!body.ok) return body.response;

    if (body.data.cvId && !cvsRepo.getById(body.data.cvId, user.id)) {
      return jsonError('Referenced CV not found.', 'NOT_FOUND', 404);
    }
    if (body.data.coverLetterId && !coverLettersRepo.getById(body.data.coverLetterId, user.id)) {
      return jsonError('Referenced cover letter not found.', 'NOT_FOUND', 404);
    }
    if (body.data.jobAnalysisId && !jobAnalysesRepo.getById(body.data.jobAnalysisId, user.id)) {
      return jsonError('Referenced job analysis not found.', 'NOT_FOUND', 404);
    }

    const safeUrl =
      body.data.jobUrl === undefined
        ? undefined
        : body.data.jobUrl
          ? sanitizeSafeUrl(body.data.jobUrl) || null
          : null;

    const updated = applicationsRepo.update(id, user.id, {
      ...body.data,
      jobUrl: safeUrl,
    });

    if (!updated) return jsonError('Application not found.', 'NOT_FOUND', 404);
    return jsonOk({ application: updated });
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const removed = applicationsRepo.remove(id, user.id);
    if (!removed) return jsonError('Application not found.', 'NOT_FOUND', 404);
    return jsonOk({ ok: true });
  });
}
