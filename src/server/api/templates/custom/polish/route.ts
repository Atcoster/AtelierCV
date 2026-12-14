import { z } from 'zod';
import { CVDesignConfigSchema } from '@/types';
import { logger } from '@/lib/security';
import { runVisualPolishWithRatchet } from '@/lib/visual-clone/visual-polish';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';
import { sanitizeDesignConfigInput } from '../schema';

const BASE64_REGEX = /^[A-Za-z0-9+/]+=*$/;

const PolishImageItemSchema = z.object({
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  base64Data: z.string().min(16).max(1_500_000).regex(BASE64_REGEX),
});

const PolishTemplatePostSchema = z
  .object({
    designConfig: CVDesignConfigSchema,
    referenceImage: PolishImageItemSchema.optional(),
    referenceImages: z.array(PolishImageItemSchema).min(1).max(4).optional(),
  })
  .refine((data) => Boolean(data.referenceImages?.length || data.referenceImage), {
    message: 'At least one reference image is required for visual polish.',
  });

/** Runs hermetic Playwright calibration + 1 AI visual polish pass guarded by a monotonic ratchet. */
export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`templates:polish:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 6,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, PolishTemplatePostSchema);
    if (!body.ok) return body.response;

    try {
      const sanitizedDesign = sanitizeDesignConfigInput(body.data.designConfig);
      const result = await runVisualPolishWithRatchet({
        userId: user.id,
        req,
        designConfig: sanitizedDesign,
        referenceImage: body.data.referenceImage,
        referenceImages: body.data.referenceImages,
        signal: req.signal,
      });
      return jsonOk(result, 200);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return jsonError('Visual polish request aborted.', 'ABORTED', 499);
      }
      logger.warn('Visual polish pass failed', {
        userId: user.id,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
      return jsonError(
        'Could not run deep visual polish right now. Please retry.',
        'POLISH_FAILED',
        500,
      );
    }
  });
}
