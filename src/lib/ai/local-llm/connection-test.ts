import type { LocalLlmPreset } from '@/types';
import {
  LOCAL_PING_TIMEOUT_MS,
  type LocalLlmConnectionTestResult,
} from './types';
import { buildLocalEndpoints, createTimeoutSignal, isAbortErr } from './http';
import { discoverLocalLlmModels, verifyOllamaModelManifest } from './discovery';
import { callLocalLlm } from './client';

/** Tests local LLM reachability and verifies the selected model cleanly without slow cold-start timeouts. */
export async function testLocalLlmConnection(input: {
  preset?: LocalLlmPreset;
  baseUrl: string;
  model?: string;
  apiKey?: string | null;
}): Promise<LocalLlmConnectionTestResult> {
  const preset = input.preset ?? 'ollama';
  const start = Date.now();
  const discovery = await discoverLocalLlmModels({
    preset,
    baseUrl: input.baseUrl,
    apiKey: input.apiKey,
  });
  if (!discovery.ok) {
    return {
      ok: false,
      provider: 'local',
      model: input.model?.trim() || '',
      latencyMs: discovery.latencyMs,
      message: discovery.error || 'Unable to reach local server',
      models: [],
    };
  }
  const chosenModel = input.model?.trim() || discovery.models[0] || '';
  if (!chosenModel) {
    return {
      ok: true,
      provider: 'local',
      model: '',
      latencyMs: discovery.latencyMs,
      message: `Connected to local server at ${discovery.normalizedBaseUrl} (${discovery.models.length} models found).`,
      models: discovery.models,
    };
  }

  // Zero-VRAM check when server already listed this model in /api/tags or /v1/models
  if (discovery.models.includes(chosenModel)) {
    if (preset === 'ollama') {
      const { rootUrl } = buildLocalEndpoints(discovery.normalizedBaseUrl);
      const showRes = await verifyOllamaModelManifest(rootUrl, chosenModel, input.apiKey);
      const latencyMs = Math.max(1, Date.now() - start);
      return showRes.ok
        ? {
            ok: true,
            provider: 'local',
            model: chosenModel,
            latencyMs,
            message: `Connected to Ollama (${chosenModel}) in ${latencyMs}ms`,
            models: discovery.models,
          }
        : {
            ok: false,
            provider: 'local',
            model: chosenModel,
            latencyMs,
            message: showRes.error,
            models: discovery.models,
          };
    }
    const latencyMs = Math.max(1, Date.now() - start);
    return {
      ok: true,
      provider: 'local',
      model: chosenModel,
      latencyMs,
      message: `Connected to Local LLM (${chosenModel}) in ${latencyMs}ms`,
      models: discovery.models,
    };
  }

  const { signal, cleanup } = createTimeoutSignal(LOCAL_PING_TIMEOUT_MS);
  try {
    await callLocalLlm({
      baseUrl: discovery.normalizedBaseUrl,
      model: chosenModel,
      apiKey: input.apiKey,
      systemPrompt: 'Respond with valid JSON only.',
      userPrompt: 'Return {"ok":true}',
      signal,
      temperature: 0,
    });
    const latencyMs = Math.max(1, Date.now() - start);
    return {
      ok: true,
      provider: 'local',
      model: chosenModel,
      latencyMs,
      message: `Connected to Local LLM (${chosenModel}) in ${latencyMs}ms`,
      models: discovery.models,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - start);
    const message = isAbortErr(err)
      ? 'Local LLM connection timed out after 30s.'
      : err instanceof Error
        ? err.message
        : 'Local LLM ping failed.';
    return {
      ok: false,
      provider: 'local',
      model: chosenModel,
      latencyMs,
      message,
      models: discovery.models,
    };
  } finally {
    cleanup();
  }
}
