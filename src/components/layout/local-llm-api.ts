import type { LocalLlmPreset, UserSettings } from '@/types';

export const CUSTOM_MODEL = '__custom__';

export const LOCAL_LLM_PRESETS: ReadonlyArray<{
  id: LocalLlmPreset;
  url: string;
  labelKey: string;
}> = [
  { id: 'ollama', url: 'http://localhost:11434', labelKey: 'aiBrain.localPresetOllama' },
  { id: 'lmstudio', url: 'http://localhost:1234/v1', labelKey: 'aiBrain.localPresetLmstudio' },
  { id: 'llamacpp', url: 'http://localhost:8080/v1', labelKey: 'aiBrain.localPresetLlamacpp' },
  { id: 'custom', url: 'http://localhost:11434/v1', labelKey: 'aiBrain.localPresetCustom' },
];

export type BusyMode = 'fetch' | 'save' | 'test' | 'activate' | 'clearKey' | 'fastMode' | null;

export interface StatusBanner {
  ok: boolean;
  latencyMs?: number;
  message: string;
}

export interface LocalModelsResponse {
  ok?: boolean;
  models?: string[];
  normalizedBaseUrl?: string;
  latencyMs?: number;
  error?: string;
}

export interface LocalTestAiResponse {
  ok?: boolean;
  latencyMs?: number;
  message?: string;
  error?: string;
  models?: string[];
  settings?: UserSettings;
}

export async function postLocalJson<T>(
  url: string,
  method: 'POST' | 'PATCH',
  body: Record<string, unknown>,
): Promise<{ ok: boolean; data: T }> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: (await res.json().catch(() => ({}))) as T };
}

export function fetchLocalModelsRequest(
  preset: LocalLlmPreset,
  baseUrl: string,
  apiKey?: string,
) {
  return postLocalJson<LocalModelsResponse>('/api/settings/local-models', 'POST', {
    preset,
    baseUrl,
    apiKey: apiKey || undefined,
  });
}

export function patchLocalSettingsRequest(patch: Record<string, unknown>) {
  return postLocalJson<{ settings?: UserSettings; error?: string }>(
    '/api/settings',
    'PATCH',
    patch,
  );
}

export function testLocalAiRequest(payload: Record<string, unknown>) {
  return postLocalJson<LocalTestAiResponse>('/api/settings/test-ai', 'POST', payload);
}
