import { z } from 'zod';
import { LocalLlmPresetSchema } from '@/types';
import { isDemoUser } from '@/lib/auth/mode';
import { discoverLocalLlmModels } from '@/lib/ai';
import { validateLocalLlmBaseUrl } from '@/lib/security';
import { settingsRepo } from '@/lib/db/repositories';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

const LocalModelsSchema = z.object({
  preset: LocalLlmPresetSchema.optional(),
  baseUrl: z.string().trim().min(1).max(300),
  apiKey: z.string().max(500).optional(),
});

/** Discovers installed models on the user's configured local or LAN LLM server. */
export async function POST(req: Request) {
  return withAuth(async (user) => {
    if (isDemoUser(user)) {
      return jsonError(
        'Local LLM discovery is disabled for demo accounts.',
        'DEMO_LOCAL_LLM_BLOCKED',
        403,
      );
    }
    const limited = enforceRateLimit(`settings:local-models:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 20,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, LocalModelsSchema);
    if (!body.ok) return body.response;

    const urlCheck = validateLocalLlmBaseUrl(body.data.baseUrl);
    if (!urlCheck.ok) {
      return jsonError(urlCheck.error, 'INVALID_LOCAL_URL', 400);
    }

    const stored = settingsRepo.getOrCreate(user.id);
    const effectiveKey =
      body.data.apiKey?.trim() || settingsRepo.getDecryptedApiKey(user.id, 'local') || undefined;

    const result = await discoverLocalLlmModels({
      preset: body.data.preset ?? stored.localLlmPreset,
      baseUrl: urlCheck.normalizedUrl,
      apiKey: effectiveKey,
    });

    return jsonOk(result);
  });
}
