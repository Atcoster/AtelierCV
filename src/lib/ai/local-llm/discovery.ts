import type { LocalLlmPreset } from '@/types';
import { validateLocalLlmBaseUrl } from '@/lib/security';
import {
  DISCOVERY_TIMEOUT_MS,
  LocalLlmSecurityError,
  MAX_LOCAL_LLM_RESPONSE_BYTES,
  type LocalModelDiscoveryResult,
} from './types';
import {
  assertNoLocalRedirect,
  buildLocalEndpoints,
  buildLocalHeaders,
  createTimeoutSignal,
  isAbortErr,
  readBoundedResponseText,
  readLocalErrorDetail,
} from './http';

const EMBED_MODEL_RE = /\b(embed|minilm|bge|e5-)\b/i;

function isEmbedModel(id: string): boolean {
  return EMBED_MODEL_RE.test(id);
}

async function fetchModelIds(
  url: string,
  headers: Record<string, string>,
  signal: AbortSignal,
  kind: 'ollama' | 'openai',
): Promise<{ ok: true; models: string[] } | { ok: false; status: number }> {
  const res = await fetch(url, { method: 'GET', headers, signal, redirect: 'manual' });
  await assertNoLocalRedirect(res);
  if (!res.ok) {
    await res.body?.cancel().catch(() => undefined);
    return { ok: false, status: res.status };
  }
  const rawBody = await readBoundedResponseText(res, MAX_LOCAL_LLM_RESPONSE_BYTES);
  const payload = JSON.parse(rawBody) as {
    models?: Array<{ name?: string; model?: string; size?: number }>;
    data?: Array<{ id?: string }>;
  };

  if (kind === 'ollama') {
    const byId = new Map<string, number>();
    for (const m of payload.models ?? []) {
      const id = (m.name || m.model || '').trim();
      if (!id || byId.has(id)) continue;
      byId.set(id, typeof m.size === 'number' && m.size > 0 ? m.size : Number.MAX_SAFE_INTEGER);
    }
    const sorted = Array.from(byId.entries())
      .sort(([idA, sizeA], [idB, sizeB]) => {
        const embDiff = Number(isEmbedModel(idA)) - Number(isEmbedModel(idB));
        if (embDiff !== 0) return embDiff;
        if (sizeA !== sizeB) return sizeA - sizeB;
        return idA.localeCompare(idB);
      })
      .map(([id]) => id);
    return { ok: true, models: sorted };
  }

  const raw = (payload.data ?? []).map((m) => m.id);
  const unique = new Set(raw.map((id) => (typeof id === 'string' ? id.trim() : '')).filter(Boolean));
  return { ok: true, models: Array.from(unique).sort((a, b) => a.localeCompare(b)) };
}

/** Discovers installed models on a validated local or LAN LLM server. */
export async function discoverLocalLlmModels(input: {
  preset?: LocalLlmPreset;
  baseUrl: string;
  apiKey?: string | null;
  signal?: AbortSignal;
}): Promise<LocalModelDiscoveryResult> {
  const urlCheck = validateLocalLlmBaseUrl(input.baseUrl);
  if (!urlCheck.ok) {
    return {
      ok: false,
      models: [],
      normalizedBaseUrl: input.baseUrl,
      latencyMs: 0,
      error: urlCheck.error,
    };
  }

  const preset = input.preset ?? 'ollama';
  const { rootUrl, v1BaseUrl } = buildLocalEndpoints(urlCheck.normalizedUrl);
  const headers = buildLocalHeaders(input.apiKey);
  const { signal, cleanup } = createTimeoutSignal(DISCOVERY_TIMEOUT_MS, input.signal);
  const start = Date.now();

  try {
    if (preset === 'ollama') {
      try {
        const ollamaRes = await fetchModelIds(`${rootUrl}/api/tags`, headers, signal, 'ollama');
        if (ollamaRes.ok) {
          return {
            ok: true,
            models: ollamaRes.models,
            normalizedBaseUrl: urlCheck.normalizedUrl,
            latencyMs: Math.max(1, Date.now() - start),
          };
        }
      } catch (err) {
        if (signal.aborted || err instanceof LocalLlmSecurityError) throw err;
      }
    }
    const v1Res = await fetchModelIds(`${v1BaseUrl}/models`, headers, signal, 'openai');
    const latencyMs = Math.max(1, Date.now() - start);
    if (!v1Res.ok) {
      const error =
        v1Res.status === 401 || v1Res.status === 403
          ? `Local LLM server rejected credentials (HTTP ${v1Res.status}).`
          : `Local LLM server returned HTTP ${v1Res.status}.`;
      return { ok: false, models: [], normalizedBaseUrl: urlCheck.normalizedUrl, latencyMs, error };
    }
    return { ok: true, models: v1Res.models, normalizedBaseUrl: urlCheck.normalizedUrl, latencyMs };
  } catch (err) {
    const error =
      err instanceof LocalLlmSecurityError
        ? err.message
        : isAbortErr(err)
          ? 'Local LLM server timed out after 8s.'
          : `Could not reach local LLM server at ${urlCheck.normalizedUrl}.`;
    return {
      ok: false,
      models: [],
      normalizedBaseUrl: urlCheck.normalizedUrl,
      latencyMs: Math.max(1, Date.now() - start),
      error,
    };
  } finally {
    cleanup();
  }
}

export async function verifyOllamaModelManifest(
  rootUrl: string,
  model: string,
  apiKey?: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { signal, cleanup } = createTimeoutSignal(5_000);
  try {
    const res = await fetch(`${rootUrl}/api/show`, {
      method: 'POST',
      headers: buildLocalHeaders(apiKey, true),
      body: JSON.stringify({ name: model }),
      signal,
      redirect: 'manual',
    });
    await assertNoLocalRedirect(res);
    if (!res.ok) {
      const detail = await readLocalErrorDetail(res, apiKey);
      return { ok: false, error: `Ollama could not load "${model}" (HTTP ${res.status}${detail}).` };
    }
    await res.body?.cancel().catch(() => undefined);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof LocalLlmSecurityError
          ? err.message
          : isAbortErr(err)
            ? 'Ollama manifest check timed out.'
            : 'Could not verify Ollama model.',
    };
  } finally {
    cleanup();
  }
}
