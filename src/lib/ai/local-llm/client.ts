import type { LocalLlmPreset } from '@/types';
import { validateLocalLlmBaseUrl } from '@/lib/security';
import type { LlmImageAttachment } from '../provider/types';
import {
  assertNoLocalRedirect,
  buildLocalEndpoints,
  buildLocalHeaders,
  readBoundedResponseText,
  readLocalErrorDetail,
} from './http';
import { tryCallOllamaFastChat } from './ollama-fast';
import { MAX_LOCAL_LLM_RESPONSE_BYTES } from './types';

function buildUserContent(
  text: string,
  images?: LlmImageAttachment[],
): string | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }> {
  if (!images || images.length === 0) return text;
  return [
    { type: 'text', text },
    ...images.map((img) => ({
      type: 'image_url' as const,
      image_url: { url: `data:${img.mimeType};base64,${img.base64Data}` },
    })),
  ];
}

async function postChatCompletion(
  endpoint: string,
  headers: Record<string, string>,
  bodyPayload: Record<string, unknown>,
  signal: AbortSignal,
): Promise<Response> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(bodyPayload),
    signal,
    redirect: 'manual',
  });
  await assertNoLocalRedirect(res);
  return res;
}

/** Sends a chat completion request (text or multimodal) to a validated local endpoint. */
export async function callLocalLlm(input: {
  baseUrl: string;
  model: string;
  preset?: LocalLlmPreset;
  fastMode?: boolean;
  apiKey?: string | null;
  systemPrompt: string;
  userPrompt: string;
  signal: AbortSignal;
  temperature?: number;
  maxTokens?: number;
  images?: LlmImageAttachment[];
}): Promise<string> {
  const urlCheck = validateLocalLlmBaseUrl(input.baseUrl);
  if (!urlCheck.ok) throw new Error(urlCheck.error);

  const { rootUrl, v1BaseUrl } = buildLocalEndpoints(urlCheck.normalizedUrl);
  const headers = buildLocalHeaders(input.apiKey, true);
  const endpoint = `${v1BaseUrl}/chat/completions`;
  const hasImages = Boolean(input.images && input.images.length > 0);
  const temperature = input.temperature ?? 0.25;
  const fastMode = Boolean(input.fastMode);
  const maxTokens = fastMode ? Math.min(input.maxTokens ?? 1600, 2048) : (input.maxTokens ?? 4096);

  if (fastMode && (input.preset ?? 'ollama') === 'ollama') {
    const fastRes = await tryCallOllamaFastChat({
      rootUrl,
      model: input.model,
      headers,
      systemPrompt: input.systemPrompt,
      userPrompt: input.userPrompt,
      temperature,
      maxTokens,
      images: input.images,
      signal: input.signal,
    });
    if (fastRes.ok) return fastRes.content;
    if (!fastRes.fallback) {
      const detail = await readLocalErrorDetail(fastRes.response, input.apiKey);
      throw new Error(`Local LLM API returned HTTP ${fastRes.response.status}${detail}`);
    }
  }

  const multimodalPayload = {
    model: input.model,
    temperature,
    max_tokens: maxTokens,
    messages: [
      { role: 'system', content: input.systemPrompt },
      { role: 'user', content: buildUserContent(input.userPrompt, input.images) },
    ],
  };

  let res = await postChatCompletion(
    endpoint,
    headers,
    {
      ...multimodalPayload,
      response_format: { type: 'json_object' },
      ...(fastMode ? { reasoning_effort: 'none' } : {}),
    },
    input.signal,
  );
  if (fastMode && (res.status === 400 || res.status === 422)) {
    await res.body?.cancel().catch(() => undefined);
    res = await postChatCompletion(
      endpoint,
      headers,
      { ...multimodalPayload, response_format: { type: 'json_object' } },
      input.signal,
    );
  }
  if (res.status === 400 || res.status === 422) {
    await res.body?.cancel().catch(() => undefined);
    res = await postChatCompletion(endpoint, headers, multimodalPayload, input.signal);
  }
  if (hasImages && (res.status === 400 || res.status === 422 || res.status === 500)) {
    // Text-only local models may reject image_url; fall back seamlessly to scanner telemetry in userPrompt
    await res.body?.cancel().catch(() => undefined);
    const textPayload = {
      model: input.model,
      temperature,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: input.systemPrompt },
        { role: 'user', content: input.userPrompt },
      ],
    };
    res = await postChatCompletion(
      endpoint,
      headers,
      {
        ...textPayload,
        response_format: { type: 'json_object' },
        ...(fastMode ? { reasoning_effort: 'none' } : {}),
      },
      input.signal,
    );
    if (res.status === 400 || res.status === 422) {
      await res.body?.cancel().catch(() => undefined);
      res = await postChatCompletion(endpoint, headers, textPayload, input.signal);
    }
  }
  if (!res.ok) {
    const detail = await readLocalErrorDetail(res, input.apiKey);
    throw new Error(`Local LLM API returned HTTP ${res.status}${detail}`);
  }
  const rawBody = await readBoundedResponseText(res, MAX_LOCAL_LLM_RESPONSE_BYTES);
  const payload = JSON.parse(rawBody) as { choices?: Array<{ message?: { content?: string } }> };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty Local LLM response.');
  return content;
}