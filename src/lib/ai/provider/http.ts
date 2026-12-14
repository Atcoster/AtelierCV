export function extractJsonObject(raw: string): string {
  const withoutThinking = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = withoutThinking.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = withoutThinking.indexOf('{');
  const lastBrace = withoutThinking.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return withoutThinking.slice(firstBrace, lastBrace + 1);
  }
  return withoutThinking;
}

const RETRYABLE_STATUSES = new Set([429, 502, 503]);

async function sleepWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return;
  await new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export async function fetchLlmWithRetry(
  url: string,
  init: RequestInit,
  signal: AbortSignal,
): Promise<Response> {
  const first = await fetch(url, { ...init, signal });
  if (!RETRYABLE_STATUSES.has(first.status)) {
    return first;
  }
  await first.body?.cancel().catch(() => undefined);
  const retryAfterRaw = first.headers?.get('retry-after');
  const retryAfterSec = retryAfterRaw ? Number(retryAfterRaw) : NaN;
  const delayMs = Number.isFinite(retryAfterSec)
    ? Math.min(2000, Math.max(200, retryAfterSec * 1000))
    : 400;
  await sleepWithAbort(delayMs, signal);
  return fetch(url, { ...init, signal });
}
