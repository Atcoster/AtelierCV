import { z } from 'zod';
import { AIAssistTaskSchema } from '@/types';
import { cvsRepo, jobAnalysesRepo } from '@/lib/db/repositories';
import { EDITOR_AI_ACTIONS, runEditorAssistant } from '@/lib/ai';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

const EditorActionSchema = z.enum(EDITOR_AI_ACTIONS);

const AiAssistPayloadSchema = z.object({
  action: z.union([EditorActionSchema, AIAssistTaskSchema]).optional(),
  task: z.union([EditorActionSchema, AIAssistTaskSchema]).optional(),
  jobAnalysisId: z.string().max(120).nullable().optional(),
  section: z.string().max(80).optional(),
  itemId: z.string().max(120).optional(),
  inputText: z.string().max(12_000).optional(),
  targetRole: z.string().max(160).optional(),
  targetCompany: z.string().max(160).optional(),
  tone: z.string().max(80).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`ai:assist:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 30,
    });
    if (limited) return limited;

    const { id } = await context.params;
    const cv = cvsRepo.getById(id, user.id);
    if (!cv) return jsonError('CV not found.', 'NOT_FOUND', 404);

    const body = await parseJsonBody(req, AiAssistPayloadSchema);
    if (!body.ok) return body.response;

    const action = body.data.action ?? body.data.task;
    if (!action) {
      return jsonError(
        'Provide either "action" or "task" specifying the AI assistance command.',
        'MISSING_ACTION',
        400,
      );
    }

    const analysisId = body.data.jobAnalysisId ?? cv.jobAnalysisId;
    const jobAnalysis = analysisId ? jobAnalysesRepo.getById(analysisId, user.id) : null;

    // Note: runEditorAssistant NEVER mutates the saved CV — user reviews & accepts in UI
    const response = await runEditorAssistant({
      action,
      profile: cv.profileSnapshot,
      userId: user.id,
      jobAnalysis,
      section: body.data.section,
      itemId: body.data.itemId,
      inputText: body.data.inputText,
      targetRole: body.data.targetRole || cv.targetRole,
      targetCompany: body.data.targetCompany || cv.targetCompany,
      tone: body.data.tone,
      documentLocale: cv.designConfig.documentLocale,
    });

    return jsonOk({
      response,
      ...response,
    });
  });
}
