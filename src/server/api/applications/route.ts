import { z } from 'zod';
import { ApplicationPrioritySchema, ApplicationStatusSchema } from '@/types';
import {
  applicationColumnsRepo,
  applicationsRepo,
  coverLettersRepo,
  cvsRepo,
  jobAnalysesRepo,
} from '@/lib/db/repositories';
import { sanitizeSafeUrl } from '@/lib/security';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const CreateApplicationSchema = z.object({
  cvId: z.string().nullable().optional(),
  coverLetterId: z.string().nullable().optional(),
  jobAnalysisId: z.string().nullable().optional(),
  companyName: z.string().trim().min(1, 'Company name is required.').max(120),
  roleTitle: z.string().trim().min(1, 'Role title is required.').max(120),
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

export async function GET() {
  return withAuth((user) => {
    const applications = applicationsRepo.listByUser(user.id);
    const columns = applicationColumnsRepo.getForUser(user.id);
    return jsonOk({ applications, columns });
  });
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const body = await parseJsonBody(req, CreateApplicationSchema);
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

    const safeUrl = body.data.jobUrl ? sanitizeSafeUrl(body.data.jobUrl) || null : null;

    const application = applicationsRepo.create(user.id, {
      ...body.data,
      jobUrl: safeUrl,
    });

    return jsonOk({ application }, 201);
  });
}
