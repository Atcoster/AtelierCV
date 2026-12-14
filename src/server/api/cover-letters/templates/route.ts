import { z } from 'zod';
import {
  CoverLetterToneSchema,
  CustomCoverLetterLayoutStyleSchema,
} from '@/types';
import { customCoverLetterTemplatesRepo } from '@/lib/db/repositories';
import {
  BUILT_IN_COVER_LETTER_TEMPLATES,
  SAFE_HEX_COLOR_REGEX,
  sanitizeFontPairing,
} from '@/lib/templates/cover-letter-templates';
import { generateAiCoverLetterTemplate } from '@/lib/ai/cover-letter-template-generator';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

const SaveDirectTemplateSchema = z.object({
  action: z.literal('save'),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  tone: CoverLetterToneSchema.optional(),
  layoutStyle: CustomCoverLetterLayoutStyleSchema.optional(),
  accentColor: z.string().trim().regex(SAFE_HEX_COLOR_REGEX).optional(),
  fontPairing: z.string().trim().max(64).optional(),
  openingGuidance: z.string().trim().max(600).optional(),
  bodyGuidance: z.string().trim().max(800).optional(),
  closingGuidance: z.string().trim().max(600).optional(),
  samplePrompt: z.string().trim().max(400).optional(),
});

const GenerateTemplateSchema = z.object({
  action: z.enum(['generate', 'preview']).optional(),
  prompt: z.string().trim().min(3).max(500),
  targetRole: z.string().trim().max(120).optional(),
  tone: CoverLetterToneSchema.optional(),
  save: z.boolean().optional(),
});

const PostCoverLetterTemplateSchema = z.union([
  SaveDirectTemplateSchema,
  GenerateTemplateSchema,
]);

export async function GET() {
  return withAuth((user) => {
    const custom = customCoverLetterTemplatesRepo.listByUser(user.id);
    return jsonOk({
      builtIn: BUILT_IN_COVER_LETTER_TEMPLATES,
      custom,
    });
  });
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`cover-letter-templates:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 12,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, PostCoverLetterTemplateSchema);
    if (!body.ok) return body.response;

    if (body.data.action === 'save') {
      try {
        const template = customCoverLetterTemplatesRepo.create(user.id, {
          name: body.data.name,
          description: body.data.description,
          tone: body.data.tone,
          layoutStyle: body.data.layoutStyle,
          accentColor: body.data.accentColor ?? '#1B4332',
          fontPairing: sanitizeFontPairing(body.data.fontPairing),
          openingGuidance: body.data.openingGuidance,
          bodyGuidance: body.data.bodyGuidance,
          closingGuidance: body.data.closingGuidance,
          samplePrompt: body.data.samplePrompt,
        });
        return jsonOk({ template }, 201);
      } catch (err) {
        const msg =
          err instanceof Error && err.message.includes('limit reached')
            ? err.message
            : 'Could not save cover letter template.';
        return jsonError(msg, 'SAVE_FAILED', 400);
      }
    }

    const generated = await generateAiCoverLetterTemplate({
      userId: user.id,
      prompt: body.data.prompt,
      targetRole: body.data.targetRole,
      tone: body.data.tone,
    });

    const shouldSave =
      body.data.action === 'preview' ? false : (body.data.save ?? true);

    if (!shouldSave) {
      return jsonOk({
        generated,
        mode: generated.mode,
        providerUsed: generated.providerUsed,
        warnings: generated.warnings,
      });
    }

    try {
      const template = customCoverLetterTemplatesRepo.create(user.id, {
        name: generated.name,
        description: generated.description,
        tone: generated.tone,
        layoutStyle: generated.layoutStyle,
        accentColor: generated.accentColor,
        fontPairing: generated.fontPairing,
        openingGuidance: generated.openingGuidance,
        bodyGuidance: generated.bodyGuidance,
        closingGuidance: generated.closingGuidance,
        samplePrompt: body.data.prompt.slice(0, 400),
      });

      return jsonOk(
        {
          template,
          generated,
          mode: generated.mode,
          providerUsed: generated.providerUsed,
          warnings: generated.warnings,
        },
        201,
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('limit reached')
          ? err.message
          : 'Could not save generated cover letter template.';
      return jsonError(msg, 'SAVE_FAILED', 400);
    }
  });
}
