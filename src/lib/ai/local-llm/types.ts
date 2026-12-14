import type { LocalLlmPreset } from '@/types';
import { LOCAL_LLM_DEFAULT_URLS } from '@/lib/security';

export const LOCAL_LLM_PRESETS: Array<{ id: LocalLlmPreset; label: string; defaultUrl: string }> = [
  { id: 'ollama', label: 'Ollama', defaultUrl: LOCAL_LLM_DEFAULT_URLS.ollama },
  { id: 'lmstudio', label: 'LM Studio', defaultUrl: LOCAL_LLM_DEFAULT_URLS.lmstudio },
  { id: 'llamacpp', label: 'llama.cpp', defaultUrl: LOCAL_LLM_DEFAULT_URLS.llamacpp },
  { id: 'custom', label: 'Custom Server', defaultUrl: LOCAL_LLM_DEFAULT_URLS.custom },
];

export interface LocalModelDiscoveryResult {
  ok: boolean;
  models: string[];
  normalizedBaseUrl: string;
  latencyMs: number;
  error?: string;
}

export interface LocalLlmConnectionTestResult {
  ok: boolean;
  provider: 'local';
  model: string;
  latencyMs: number;
  message: string;
  models: string[];
}

export const DISCOVERY_TIMEOUT_MS = 8_000;
export const LOCAL_PING_TIMEOUT_MS = 30_000;
export const MAX_LOCAL_LLM_RESPONSE_BYTES = 2 * 1024 * 1024;
export const MAX_LOCAL_ERROR_BYTES = 8 * 1024;

export class LocalLlmSecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LocalLlmSecurityError';
  }
}
