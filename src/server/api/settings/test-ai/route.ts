import { z } from 'zod';
import { LocalLlmPresetSchema } from '@/types';
import { isDemoUser } from '@/lib/auth/mode';
import { testAiProviderConnection } from '@/lib/ai';
import { validateLocalLlmBaseUrl } from '@/lib/security';
import { settingsRepo } from '@/lib/db/repositories';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

const TestAiSchema = z.object({
  provider: z.enum(['openai', 'anthropic', 'gemini', 'local']),
  apiKey: z.string().trim().max(500).optional(),
  model: z.string().trim().max(120).optional(),
  localLlmPreset: LocalLlmPresetSchema.optional(),
  localLlmBaseUrl: z.string().trim().max(300).optional(),
  localLlmKey: z.string().trim().max(500).optional(),
  saveOnSuccess: z.boolean().optional().default(false),
  setAsActive: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`settings:test-ai:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 10,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, TestAiSchema);
    if (!body.ok) return body.response;

    const { provider, model, saveOnSuccess, setAsActive } = body.data;

    if (provider === 'local') {
      if (isDemoUser(user)) {
        return jsonError(
          'Local LLM endpoints are disabled for demo accounts.',
          'DEMO_LOCAL_LLM_BLOCKED',
          403,
        );
      }
      const stored = settingsRepo.getOrCreate(user.id);
      const preset = body.data.localLlmPreset ?? stored.localLlmPreset;
      const rawBaseUrl = body.data.localLlmBaseUrl?.trim() || stored.localLlmBaseUrl;
      const urlCheck = validateLocalLlmBaseUrl(rawBaseUrl);
      if (!urlCheck.ok) {
        return jsonError(urlCheck.error, 'INVALID_LOCAL_URL', 400);
      }

      const suppliedLocalKey =
        body.data.localLlmKey?.trim() || body.data.apiKey?.trim() || '';
      const effectiveLocalKey =
        suppliedLocalKey || settingsRepo.getDecryptedApiKey(user.id, 'local') || '';
      const requestedModel = model?.trim() || stored.localLlmModel || undefined;

      const result = await testAiProviderConnection({
        provider: 'local',
        apiKey: effectiveLocalKey || undefined,
        model: requestedModel,
        localLlmPreset: preset,
        localLlmBaseUrl: urlCheck.normalizedUrl,
      });

      if (result.ok && saveOnSuccess) {
        const effectiveModel = (result.model || requestedModel || '').trim();
        const patch: Parameters<typeof settingsRepo.update>[1] = {
          localLlmPreset: preset,
          localLlmBaseUrl: urlCheck.normalizedUrl,
        };
        if (suppliedLocalKey) {
          patch.localLlmKey = suppliedLocalKey;
        }
        if (effectiveModel) {
          patch.localLlmModel = effectiveModel;
          patch.aiModels = { local: effectiveModel };
        }
        if (setAsActive) {
          patch.aiProvider = 'local';
        }
        const settings = settingsRepo.update(user.id, patch);
        return jsonOk({ ...result, settings });
      }

      return jsonOk(result);
    }

    const suppliedKey = body.data.apiKey?.trim() || '';
    const effectiveKey =
      suppliedKey || settingsRepo.getDecryptedApiKey(user.id, provider) || '';

    if (!effectiveKey) {
      return jsonError(
        `No API key provided or saved for ${provider}.`,
        'API_KEY_REQUIRED',
        400,
      );
    }

    const result = await testAiProviderConnection({
      provider,
      apiKey: effectiveKey,
      model: model || undefined,
    });

    if (result.ok && saveOnSuccess) {
      const patch: Parameters<typeof settingsRepo.update>[1] = {};
      if (suppliedKey) {
        if (provider === 'openai') patch.openAiKey = suppliedKey;
        else if (provider === 'anthropic') patch.anthropicKey = suppliedKey;
        else patch.geminiKey = suppliedKey;
      }
      if (model) {
        patch.aiModel = model;
        patch.aiModels = { [provider]: model };
      }
      if (setAsActive) {
        patch.aiProvider = provider;
      }

      const settings = settingsRepo.update(user.id, patch);
      return jsonOk({ ...result, settings });
    }

    return jsonOk(result);
  });
}
