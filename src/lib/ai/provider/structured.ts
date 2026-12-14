import { z } from 'zod';
import { logger } from '@/lib/security';
import { callLocalLlm } from '../local-llm';
import { callAnthropic, callGemini, callOpenAi } from './clients';
import { loadProviderContext } from './context';
import { extractJsonObject } from './http';
import { redactPiiForExternalLlm, restoreCandidateNameInValue } from './pii';
import { buildFallbackCandidateOrder } from './resolution';
import {
  DEFAULT_MODELS,
  type LlmImageAttachment,
  type LlmPiiContext,
  type StructuredAiResult,
} from './types';

export async function generateStructuredJson<T>(input: {
  userId?: string;
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  deterministicBuilder: () => T;
  piiContext?: LlmPiiContext;
  temperature?: number;
  maxTokens?: number;
  images?: LlmImageAttachment[];
  signal?: AbortSignal;
}): Promise<StructuredAiResult<T>> {
  const ctx = loadProviderContext(input.userId);
  const candidates = buildFallbackCandidateOrder(ctx);
  const warnings: string[] = [];

  if (candidates.length === 0) {
    return {
      data: input.deterministicBuilder(),
      providerUsed: 'deterministic',
      modelUsed: DEFAULT_MODELS.deterministic,
      mode: 'deterministic-fallback',
      warnings,
    };
  }

  const clampedTemp =
    typeof input.temperature === 'number'
      ? Math.max(0, Math.min(1, input.temperature))
      : 0.25;

  for (const candidate of candidates) {
    if (input.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const isLocal = candidate.provider === 'local';
    const shouldRedact = ctx.privacyRedactPii && !isLocal;
    const systemPrompt = shouldRedact
      ? redactPiiForExternalLlm(input.systemPrompt, input.piiContext)
      : input.systemPrompt;
    const userPrompt = shouldRedact
      ? redactPiiForExternalLlm(input.userPrompt, input.piiContext)
      : input.userPrompt;
    const timeoutMs = isLocal ? 120_000 : input.images?.length ? 35_000 : 16_000;

    const controller = new AbortController();
    const onParentAbort = () => controller.abort();
    input.signal?.addEventListener('abort', onParentAbort, { once: true });
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      let rawOutput = '';
      if (candidate.provider === 'local') {
        rawOutput = await callLocalLlm({
          baseUrl: candidate.baseUrl ?? ctx.localLlmBaseUrl,
          model: candidate.model,
          preset: ctx.localLlmPreset,
          fastMode: ctx.localLlmFastMode,
          apiKey: candidate.apiKey || undefined,
          systemPrompt,
          userPrompt,
          signal: controller.signal,
          temperature: clampedTemp,
          maxTokens: input.maxTokens,
          images: input.images,
        });
      } else if (candidate.provider === 'openai') {
        rawOutput = await callOpenAi(
          candidate.apiKey,
          candidate.model,
          systemPrompt,
          userPrompt,
          controller.signal,
          { temperature: clampedTemp, images: input.images },
        );
      } else if (candidate.provider === 'anthropic') {
        rawOutput = await callAnthropic(
          candidate.apiKey,
          candidate.model,
          systemPrompt,
          userPrompt,
          controller.signal,
          { temperature: clampedTemp, images: input.images },
        );
      } else {
        rawOutput = await callGemini(
          candidate.apiKey,
          candidate.model,
          systemPrompt,
          userPrompt,
          controller.signal,
          { temperature: clampedTemp, images: input.images },
        );
      }

      const parsedJson = JSON.parse(extractJsonObject(rawOutput)) as unknown;
      const restoredJson =
        shouldRedact && input.piiContext
          ? restoreCandidateNameInValue(parsedJson, input.piiContext)
          : parsedJson;
      const validated = input.schema.safeParse(restoredJson);
      if (!validated.success) {
        throw new Error('LLM JSON failed schema validation.');
      }

      return {
        data: validated.data,
        providerUsed: candidate.provider,
        modelUsed: candidate.model,
        mode: 'llm',
        warnings,
      };
    } catch (err) {
      if (input.signal?.aborted) {
        throw err instanceof Error ? err : new DOMException('Aborted', 'AbortError');
      }
      logger.warn('AI provider call failed; attempting next connected provider or deterministic fallback', {
        provider: candidate.provider,
        model: candidate.model,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
      warnings.push(
        isLocal
          ? 'Local LLM call was unavailable or invalid.'
          : `External ${candidate.provider} call was unavailable or invalid.`,
      );
    } finally {
      clearTimeout(timeout);
      input.signal?.removeEventListener('abort', onParentAbort);
    }
  }

  warnings.push('Used local deterministic grounded engine.');
  return {
    data: input.deterministicBuilder(),
    providerUsed: 'deterministic',
    modelUsed: DEFAULT_MODELS.deterministic,
    mode: 'deterministic-fallback',
    warnings,
  };
}
