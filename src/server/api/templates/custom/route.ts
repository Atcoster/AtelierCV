import { customCvTemplatesRepo } from '@/lib/db/repositories';
import { generateAiCvTemplate } from '@/lib/ai/template-generator';
import { logger } from '@/lib/security';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';
import { CustomTemplatePostSchema, sanitizeDesignConfigInput } from './schema';

export async function GET() {
  return withAuth((user) => {
    const templates = customCvTemplatesRepo.listByUser(user.id);
    return jsonOk({ templates });
  });
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`templates:custom:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 24,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, CustomTemplatePostSchema);
    if (!body.ok) return body.response;

    const payload = body.data;

    if (payload.action === 'save') {
      const name = payload.name?.trim();
      if (!name) {
        return jsonError('Template name is required to save.', 'VALIDATION_ERROR', 400);
      }
      if (!payload.designConfig) {
        return jsonError('Design configuration is required to save.', 'VALIDATION_ERROR', 400);
      }

      try {
        const sanitizedDesign = sanitizeDesignConfigInput(payload.designConfig);
        const template = customCvTemplatesRepo.create(user.id, {
          name,
          description: payload.description ?? '',
          category: payload.category ?? 'editorial',
          baseTemplateId: payload.baseTemplateId ?? 'editorial-classic',
          designConfig: sanitizedDesign,
          samplePrompt: payload.samplePrompt ?? payload.prompt ?? '',
        });
        return jsonOk({ template }, 201);
      } catch (err) {
        const message =
          err instanceof Error && err.message.includes('limit reached')
            ? err.message
            : 'Could not save custom template.';
        logger.warn('Failed to save custom CV template', {
          userId: user.id,
          reason: err instanceof Error ? err.message : 'Unknown error',
        });
        return jsonError(message, 'SAVE_FAILED', 400);
      }
    }

    // Default action: 'generate'
    const prompt = payload.prompt?.trim() || '';
    const targetRole = payload.targetRole?.trim() || '';
    const hasVisualHints = Boolean(payload.visualHints || payload.referenceVisualHintsList?.length);
    if (!prompt && !targetRole && !hasVisualHints) {
      return jsonError(
        'Please describe your desired CV style, enter a target role, or attach a reference image.',
        'VALIDATION_ERROR',
        400,
      );
    }

    try {
      const generated = await generateAiCvTemplate({
        userId: user.id,
        prompt: prompt || (hasVisualHints ? '' : `${targetRole} CV template`),
        targetRole: targetRole || undefined,
        jobDescription: payload.jobDescription || undefined,
        preferredBaseTemplateId: payload.preferredBaseTemplateId || undefined,
        variationSeed: payload.variationSeed,
        excludeBaseTemplateIds: payload.excludeBaseTemplateIds,
        visualHints: payload.visualHints,
        referenceVisualHintsList: payload.referenceVisualHintsList,
        referenceImages: payload.referenceImages,
      });

      const samplePrompt = (
        payload.samplePrompt ||
        prompt ||
        targetRole ||
        'Visual reference template'
      ).slice(0, 400);

      if (payload.save === false) {
        return jsonOk(
          {
            preview: {
              name: generated.name,
              description: generated.description,
              category: generated.category,
              baseTemplateId: generated.baseTemplateId,
              designConfig: generated.designConfig,
              samplePrompt,
            },
            mode: generated.mode,
            providerUsed: generated.providerUsed,
            modelUsed: generated.modelUsed,
            warnings: generated.warnings,
          },
          200,
        );
      }

      const template = customCvTemplatesRepo.create(user.id, {
        name: payload.name?.trim() || generated.name,
        description: payload.description?.trim() || generated.description,
        category: payload.category ?? generated.category,
        baseTemplateId: generated.baseTemplateId,
        designConfig: generated.designConfig,
        samplePrompt,
      });

      return jsonOk(
        {
          template,
          mode: generated.mode,
          providerUsed: generated.providerUsed,
          modelUsed: generated.modelUsed,
          warnings: generated.warnings,
        },
        201,
      );
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('limit reached')
          ? err.message
          : 'Could not generate custom CV template right now. Please retry.';
      logger.warn('Failed to generate custom CV template', {
        userId: user.id,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
      return jsonError(message, 'GENERATION_FAILED', 400);
    }
  });
}
