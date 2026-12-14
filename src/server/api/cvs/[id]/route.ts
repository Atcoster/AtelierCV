import { z } from 'zod';
import {
  ATSReportSchema,
  CareerProfileSchema,
  CVDesignConfigSchema,
} from '@/types';
import { cvsRepo, jobAnalysesRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const PatchCvSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  targetRole: z.string().trim().max(120).optional(),
  targetCompany: z.string().trim().max(120).optional(),
  templateId: z.string().trim().min(1).max(80).optional(),
  profileSnapshot: CareerProfileSchema.optional(),
  designConfig: CVDesignConfigSchema.optional(),
  atsReport: ATSReportSchema.nullable().optional(),
  jobAnalysisId: z.string().nullable().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const cv = cvsRepo.getById(id, user.id);
    if (!cv) return jsonError('CV not found.', 'NOT_FOUND', 404);
    return jsonOk({ cv });
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const body = await parseJsonBody(req, PatchCvSchema);
    if (!body.ok) return body.response;

    if (body.data.jobAnalysisId) {
      const ownedAnalysis = jobAnalysesRepo.getById(body.data.jobAnalysisId, user.id);
      if (!ownedAnalysis) {
        return jsonError('Referenced job analysis not found.', 'NOT_FOUND', 404);
      }
    }

    const updated = cvsRepo.update(id, user.id, body.data);
    if (!updated) return jsonError('CV not found.', 'NOT_FOUND', 404);
    if (new URL(req.url).searchParams.get('minimal') === '1') {
      return jsonOk({ ok: true, id: updated.id, updatedAt: updated.updatedAt });
    }
    return jsonOk({ cv: updated });
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const removed = cvsRepo.remove(id, user.id);
    if (!removed) return jsonError('CV not found.', 'NOT_FOUND', 404);
    return jsonOk({ ok: true });
  });
}
