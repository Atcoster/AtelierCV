import type { AIApplyMode, AIProvider, LocalLlmPreset, ProviderModelMap } from '@/types';
import { getDb } from '@/lib/db/client';
import { settingsRepo } from '@/lib/db/repositories';
import { LOCAL_LLM_DEFAULT_URLS, logger } from '@/lib/security';
import { DEFAULT_MODELS, type ExternalAiProvider, type ProviderContext } from './types';

function isModelMismatchedForProvider(provider: ExternalAiProvider, model: string): boolean {
  const lower = model.toLowerCase();
  if (provider === 'openai') {
    return lower.startsWith('claude-') || lower.startsWith('gemini-');
  }
  if (provider === 'anthropic') {
    return lower.startsWith('gpt-') || lower.startsWith('o1') || lower.startsWith('o3') || lower.startsWith('gemini-');
  }
  return lower.startsWith('gpt-') || lower.startsWith('o1') || lower.startsWith('o3') || lower.startsWith('claude-');
}

export function selectModelForProvider(
  provider: ExternalAiProvider,
  customModel: string,
  allowCustomModel: boolean,
): string {
  if (!allowCustomModel || !customModel) return DEFAULT_MODELS[provider];
  if (isModelMismatchedForProvider(provider, customModel)) {
    return DEFAULT_MODELS[provider];
  }
  return customModel;
}

function isEphemeralUser(userId?: string): boolean {
  if (!userId) return false;
  try {
    const row = getDb()
      .prepare('SELECT is_ephemeral FROM users WHERE id = ?')
      .get(userId) as { is_ephemeral?: number } | undefined;
    return Number(row?.is_ephemeral ?? 0) === 1;
  } catch {
    return false;
  }
}

export function loadProviderContext(userId?: string): ProviderContext {
  let preferred: AIProvider = 'auto';
  let customModel = '';
  let aiModels: ProviderModelMap = {};
  let aiAutoFallback = true;
  let privacyRedactPii = true;
  let aiApplyMode: AIApplyMode = 'review';
  let localLlmPreset: LocalLlmPreset = 'ollama';
  let localLlmBaseUrl = LOCAL_LLM_DEFAULT_URLS.ollama;
  let localLlmModel = '';
  let localLlmFastMode = false;
  let localLlmKey: string | null = null;
  let hasLocalLlmKey = false;
  let userOpenAi: string | null = null;
  let userAnthropic: string | null = null;
  let userGemini: string | null = null;

  if (userId) {
    try {
      const settings = settingsRepo.getOrCreate(userId);
      preferred = settings.aiProvider;
      customModel = settings.aiModel.trim();
      aiModels = settings.aiModels;
      aiAutoFallback = settings.aiAutoFallback;
      privacyRedactPii = settings.privacyRedactPii;
      aiApplyMode = settings.aiApplyMode;
      localLlmPreset = settings.localLlmPreset;
      localLlmBaseUrl = settings.localLlmBaseUrl;
      localLlmModel = (settings.localLlmModel || settings.aiModels.local || '').trim();
      localLlmFastMode = settings.localLlmFastMode;
      localLlmKey = settingsRepo.getDecryptedApiKey(userId, 'local');
      hasLocalLlmKey = settings.hasLocalLlmKey || Boolean(localLlmKey);
      userOpenAi = settingsRepo.getDecryptedApiKey(userId, 'openai');
      userAnthropic = settingsRepo.getDecryptedApiKey(userId, 'anthropic');
      userGemini = settingsRepo.getDecryptedApiKey(userId, 'gemini');
    } catch (err) {
      logger.warn('Failed to load user AI settings; defaulting to safe provider config', {
        userId,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  const allowServerEnvKeys =
    process.env.ALLOW_DEMO_SERVER_AI_KEYS === 'true' || !isEphemeralUser(userId);

  return {
    preferred,
    customModel,
    aiModels,
    aiAutoFallback,
    privacyRedactPii,
    aiApplyMode,
    localLlmPreset,
    localLlmBaseUrl,
    localLlmModel,
    localLlmFastMode,
    localLlmKey,
    hasLocalLlmKey,
    keys: {
      openai: userOpenAi || (allowServerEnvKeys ? process.env.OPENAI_API_KEY?.trim() || null : null),
      anthropic: userAnthropic || (allowServerEnvKeys ? process.env.ANTHROPIC_API_KEY?.trim() || null : null),
      gemini: userGemini || (allowServerEnvKeys ? process.env.GEMINI_API_KEY?.trim() || null : null),
    },
  };
}
