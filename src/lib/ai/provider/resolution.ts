import { loadProviderContext, selectModelForProvider } from './context';
import {
  DEFAULT_MODELS,
  type ConnectedProvidersSummary,
  type ExternalAiProvider,
  type ProviderContext,
  type ProviderResolution,
  type ResolvedCandidate,
} from './types';

export function buildFallbackCandidateOrder(ctx: ProviderContext): ResolvedCandidate[] {
  if (ctx.preferred === 'deterministic') {
    return [];
  }

  if (ctx.preferred === 'local') {
    if (!ctx.localLlmBaseUrl || !ctx.localLlmModel) return [];
    return [
      {
        provider: 'local',
        model: ctx.localLlmModel,
        apiKey: ctx.localLlmKey ?? '',
        baseUrl: ctx.localLlmBaseUrl,
      },
    ];
  }

  const cloudOrder: ExternalAiProvider[] = ['gemini', 'openai', 'anthropic'];

  if (ctx.preferred === 'auto') {
    const cloudCandidates: ResolvedCandidate[] = [];
    for (const provider of cloudOrder) {
      const apiKey = ctx.keys[provider];
      if (!apiKey) continue;
      const modelHint = (ctx.aiModels[provider] || (cloudCandidates.length === 0 ? ctx.customModel : '')).trim();
      cloudCandidates.push({
        provider,
        model: selectModelForProvider(provider, modelHint, true),
        apiKey,
      });
    }
    if (cloudCandidates.length > 0) {
      return ctx.aiAutoFallback ? cloudCandidates : cloudCandidates.slice(0, 1);
    }
    if (ctx.localLlmBaseUrl && ctx.localLlmModel) {
      return [
        {
          provider: 'local',
          model: ctx.localLlmModel,
          apiKey: ctx.localLlmKey ?? '',
          baseUrl: ctx.localLlmBaseUrl,
        },
      ];
    }
    return [];
  }

  const candidates: ResolvedCandidate[] = [];
  const primaryKey = ctx.keys[ctx.preferred];
  if (primaryKey) {
    const primaryHint = (ctx.aiModels[ctx.preferred] || ctx.customModel).trim();
    candidates.push({
      provider: ctx.preferred,
      model: selectModelForProvider(ctx.preferred, primaryHint, true),
      apiKey: primaryKey,
    });
  }

  if (ctx.aiAutoFallback) {
    for (const provider of cloudOrder) {
      if (provider === ctx.preferred) continue;
      const apiKey = ctx.keys[provider];
      if (!apiKey) continue;
      candidates.push({
        provider,
        model: selectModelForProvider(provider, (ctx.aiModels[provider] || '').trim(), true),
        apiKey,
      });
    }
  }

  return candidates;
}

export function resolveProviderConfig(userId?: string): ProviderResolution {
  const ctx = loadProviderContext(userId);
  const [primary] = buildFallbackCandidateOrder(ctx);

  if (!primary) {
    return {
      provider: 'deterministic',
      model: DEFAULT_MODELS.deterministic,
      apiKey: null,
      privacyRedactPii: ctx.privacyRedactPii,
    };
  }

  return {
    provider: primary.provider,
    model: primary.model,
    apiKey: primary.provider === 'local' ? ctx.localLlmKey : primary.apiKey,
    privacyRedactPii: ctx.privacyRedactPii,
  };
}

export function getConnectedProvidersSummary(userId: string): ConnectedProvidersSummary {
  const ctx = loadProviderContext(userId);
  const resolved = resolveProviderConfig(userId);

  return {
    activeProvider: resolved.provider,
    activeModel: resolved.model,
    aiApplyMode: ctx.aiApplyMode,
    privacyRedactPii: ctx.privacyRedactPii,
    aiAutoFallback: ctx.aiAutoFallback,
    connected: {
      openai: Boolean(ctx.keys.openai),
      gemini: Boolean(ctx.keys.gemini),
      anthropic: Boolean(ctx.keys.anthropic),
    },
    local: {
      configured: Boolean(ctx.localLlmBaseUrl && ctx.localLlmModel),
      preset: ctx.localLlmPreset,
      baseUrl: ctx.localLlmBaseUrl,
      model: ctx.localLlmModel,
      hasKey: ctx.hasLocalLlmKey,
    },
  };
}
