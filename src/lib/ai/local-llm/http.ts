import {
  LocalLlmSecurityError,
  MAX_LOCAL_ERROR_BYTES,
  MAX_LOCAL_LLM_RESPONSE_BYTES,
} from './types';

export async function assertNoLocalRedirect(res: Response): Promise<void> {
  if (res.status >= 300 && res.status < 400) {
    await res.body?.cancel().catch(() => undefined);
    throw new LocalLlmSecurityError(
      `Local LLM server returned a redirect (HTTP ${res.status}), which is blocked for security.`,
    );
  }
}

export async function readBoundedResponseText(
  res: Response,
  maxBytes = MAX_LOCAL_LLM_RESPONSE_BYTES,
): Promise<string> {
  const declaredLen = res.headers.get('content-length');
  if (declaredLen !== null) {
    const parsedLen = Number(declaredLen);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      await res.body?.cancel().catch(() => undefined);
      throw new LocalLlmSecurityError(
        `Local LLM response size (${parsedLen} bytes) exceeds the ${maxBytes}-byte limit.`,
      );
    }
  }

  if (!res.body) {
    const text = await res.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new LocalLlmSecurityError(
        `Local LLM response exceeded the ${maxBytes}-byte limit.`,
      );
    }
    return text;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => undefined);
          throw new LocalLlmSecurityError(
            `Local LLM response stream exceeded the ${maxBytes}-byte limit.`,
          );
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, total).toString('utf8');
}

export function buildLocalEndpoints(normalizedUrl: string): { rootUrl: string; v1BaseUrl: string } {
  const rootUrl = normalizedUrl.replace(/\/v1$/i, '');
  const v1BaseUrl = /\/v1$/i.test(normalizedUrl) ? normalizedUrl : `${rootUrl}/v1`;
  return { rootUrl, v1BaseUrl };
}

export function buildLocalHeaders(apiKey?: string | null, includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  const trimmedKey = apiKey?.trim();
  if (trimmedKey) headers.Authorization = `Bearer ${trimmedKey}`;
  return headers;
}

export function createTimeoutSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onAbort);
    },
  };
}

export function isAbortErr(err: unknown): boolean {
  return err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted'));
}

function sanitizeLocalErrorText(raw: string, apiKey?: string | null): string {
  let msg = raw.replace(/\s+/g, ' ').trim();
  const key = apiKey?.trim();
  if (key && key.length >= 6) msg = msg.split(key).join('[REDACTED]');
  msg = msg.replace(/\b(?:sk-[A-Za-z0-9_-]{6,}|AIza[A-Za-z0-9_-]{6,})\b/g, '[REDACTED]');
  return msg.slice(0, 160);
}

export async function readLocalErrorDetail(res: Response, apiKey?: string | null): Promise<string> {
  try {
    const raw = (await readBoundedResponseText(res, MAX_LOCAL_ERROR_BYTES)).slice(0, 300).trim();
    if (!raw) return '';
    try {
      const parsed = JSON.parse(raw) as { error?: { message?: unknown } | unknown };
      const msg =
        typeof parsed.error === 'string'
          ? parsed.error
          : parsed.error &&
              typeof parsed.error === 'object' &&
              'message' in parsed.error &&
              typeof (parsed.error as { message?: unknown }).message === 'string'
            ? (parsed.error as { message: string }).message
            : raw;
      const safe = sanitizeLocalErrorText(msg, apiKey);
      return safe ? ` (${safe})` : '';
    } catch {
      const safe = sanitizeLocalErrorText(raw, apiKey);
      return safe ? ` (${safe})` : '';
    }
  } catch {
    return '';
  }
}
