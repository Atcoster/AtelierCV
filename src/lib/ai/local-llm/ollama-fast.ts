import type { LlmImageAttachment } from '../provider/types';
import { assertNoLocalRedirect, readBoundedResponseText } from './http';
import { MAX_LOCAL_LLM_RESPONSE_BYTES } from './types';

/**
 * Computes a tight Ollama context window based on prompt length and reply cap
 * to reduce KV-cache VRAM pressure while preserving headroom.
 */
export function computeDynamicOllamaNumCtx(
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number,
): number {
  const estimatedPromptTokens = Math.ceil((systemPrompt.length + userPrompt.length) / 3);
  const raw = estimatedPromptTokens + maxTokens + 512;
  const rounded = Math.ceil(raw / 1024) * 1024;
  return Math.max(4096, Math.min(16384, rounded));
}

/**
 * Attempts a fast native Ollama `/api/chat` request with `think: false`,
 * `keep_alive: "30m"`, native JSON format, and dynamic `num_ctx`.
 */
export async function tryCallOllamaFastChat(input: {
  rootUrl: string;
  model: string;
  headers: Record<string, string>;
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  maxTokens: number;
  images?: LlmImageAttachment[];
  signal: AbortSignal;
}): Promise<
  | { ok: true; content: string }
  | { ok: false; fallback: true }
  | { ok: false; fallback: false; response: Response }
> {
  const hasImages = Boolean(input.images && input.images.length > 0);
  const numCtx = computeDynamicOllamaNumCtx(
    input.systemPrompt,
    input.userPrompt,
    input.maxTokens,
  );
  const res = await fetch(`${input.rootUrl}/api/chat`, {
    method: 'POST',
    headers: input.headers,
    signal: input.signal,
    redirect: 'manual',
    body: JSON.stringify({
      model: input.model,
      stream: false,
      think: false,
      format: 'json',
      keep_alive: '30m',
      options: {
        temperature: input.temperature,
        num_predict: input.maxTokens,
        num_ctx: numCtx,
      },
      messages: [
        { role: 'system', content: input.systemPrompt },
        {
          role: 'user',
          content: input.userPrompt,
          ...(hasImages ? { images: input.images!.map((img) => img.base64Data) } : {}),
        },
      ],
    }),
  });
  await assertNoLocalRedirect(res);

  if (
    res.status === 400 ||
    res.status === 404 ||
    res.status === 422 ||
    (hasImages && res.status === 500)
  ) {
    await res.body?.cancel().catch(() => undefined);
    return { ok: false, fallback: true };
  }
  if (!res.ok) {
    return { ok: false, fallback: false, response: res };
  }

  const rawBody = await readBoundedResponseText(res, MAX_LOCAL_LLM_RESPONSE_BYTES);
  const parsed = JSON.parse(rawBody) as { message?: { content?: string } };
  const content = parsed.message?.content;
  if (!content) {
    return { ok: false, fallback: true };
  }
  return { ok: true, content };
}
