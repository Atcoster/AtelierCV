import type { LocalLlmPreset } from '@/types';
import { LOCAL_LLM_DEFAULT_URLS } from '@/lib/security';
import { testLocalLlmConnection } from '../local-llm';
import { selectModelForProvider } from './context';
import { extractProviderErrorDetail, formatConnectionError } from './errors';
import {
  PROVIDER_LABELS,
  type ExternalAiProvider,
  type ProviderConnectionTestResult,
} from './types';

function sendPingRequest(
  provider: ExternalAiProvider,
  apiKey: string,
  model: string,
  signal: AbortSignal,
): Promise<Response> {
  if (provider === 'openai') {
    const useCompletionTokens = /^o[134]|^gpt-5/i.test(model);
    return fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        ...(useCompletionTokens
          ? { max_completion_tokens: 64 }
          : { max_tokens: 64, temperature: 0 }),
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Respond with valid JSON only.' },
          { role: 'user', content: 'Return {"ok":true}' },
        ],
      }),
      signal,
    });
  }

  if (provider === 'anthropic') {
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 32,
        temperature: 0,
        system: 'Respond with valid JSON only.',
        messages: [{ role: 'user', content: 'Return {"ok":true}' }],
      }),
      signal,
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  return fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: 'Return {"ok":true}' }] }],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 128,
        responseMimeType: 'application/json',
      },
    }),
    signal,
  });
}

export async function testAiProviderConnection(input: {
  provider: ExternalAiProvider | 'local';
  apiKey?: string;
  model?: string;
  localLlmPreset?: LocalLlmPreset;
  localLlmBaseUrl?: string;
}): Promise<ProviderConnectionTestResult> {
  if (input.provider === 'local') {
    return testLocalLlmConnection({
      preset: input.localLlmPreset ?? 'ollama',
      baseUrl: input.localLlmBaseUrl ?? LOCAL_LLM_DEFAULT_URLS.ollama,
      model: input.model,
      apiKey: input.apiKey,
    });
  }

  const apiKey = (input.apiKey ?? '').trim();
  const model = selectModelForProvider(
    input.provider,
    input.model?.trim() ?? '',
    Boolean(input.model?.trim()),
  );
  const label = PROVIDER_LABELS[input.provider];

  if (!apiKey) {
    return {
      ok: false,
      provider: input.provider,
      model,
      latencyMs: 0,
      message: 'API key is required to test connection.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  const start = Date.now();

  try {
    const res = await sendPingRequest(input.provider, apiKey, model, controller.signal);
    const latencyMs = Math.max(1, Date.now() - start);

    if (!res.ok) {
      const detail = await extractProviderErrorDetail(res, apiKey);
      const baseMsg = formatConnectionError(input.provider, model, res.status);
      return {
        ok: false,
        provider: input.provider,
        model,
        latencyMs,
        message: detail ? `${baseMsg} (${detail})` : baseMsg,
      };
    }

    await res.body?.cancel().catch(() => undefined);

    return {
      ok: true,
      provider: input.provider,
      model,
      latencyMs,
      message: `Connected to ${label} (${model}) in ${latencyMs}ms`,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - start);
    const isAbort =
      err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted'));
    return {
      ok: false,
      provider: input.provider,
      model,
      latencyMs,
      message: isAbort
        ? `Connection to ${label} timed out after 12s.`
        : `Could not reach ${label} API. Check network connectivity.`,
    };
  } finally {
    clearTimeout(timeout);
  }
}
