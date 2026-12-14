import type { AIApplyMode, AIProvider, LocalLlmPreset, ProviderModelMap } from '@/types';

export type ExternalAiProvider = 'openai' | 'anthropic' | 'gemini';
export type ResolvedProvider = ExternalAiProvider | 'local' | 'deterministic';

export interface LlmImageAttachment {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64Data: string;
}

export interface AIModelPreset {
  id: string;
  label: string;
  tier: 'fast' | 'balanced' | 'flagship';
  recommended?: boolean;
}

export const AI_MODEL_PRESETS: Record<ExternalAiProvider, AIModelPreset[]> = {
  openai: [
    {
      id: 'gpt-4o-mini',
      label: 'GPT-4o mini (Fast & reliable)',
      tier: 'fast',
      recommended: true,
    },
    {
      id: 'gpt-4o',
      label: 'GPT-4o (High quality)',
      tier: 'flagship',
    },
    {
      id: 'gpt-4.1-mini',
      label: 'GPT-4.1 mini (Latest compact)',
      tier: 'balanced',
    },
  ],
  gemini: [
    {
      id: 'gemini-2.5-flash',
      label: 'Gemini 2.5 Flash (Fast & sharp)',
      tier: 'fast',
      recommended: true,
    },
    {
      id: 'gemini-2.5-pro',
      label: 'Gemini 2.5 Pro (Deep reasoning)',
      tier: 'flagship',
    },
    {
      id: 'gemini-2.0-flash',
      label: 'Gemini 2.0 Flash (Classic fast)',
      tier: 'balanced',
    },
  ],
  anthropic: [
    {
      id: 'claude-3-5-haiku-latest',
      label: 'Claude 3.5 Haiku (Fast & crisp)',
      tier: 'fast',
      recommended: true,
    },
    {
      id: 'claude-sonnet-4-20250514',
      label: 'Claude Sonnet 4 (Flagship writing)',
      tier: 'flagship',
    },
    {
      id: 'claude-3-5-sonnet-latest',
      label: 'Claude 3.5 Sonnet (Editorial)',
      tier: 'balanced',
    },
  ],
};

export interface ProviderResolution {
  provider: ResolvedProvider;
  model: string;
  apiKey: string | null;
  privacyRedactPii: boolean;
}

export interface ConnectedProvidersSummary {
  activeProvider: ResolvedProvider;
  activeModel: string;
  aiApplyMode: AIApplyMode;
  privacyRedactPii: boolean;
  aiAutoFallback: boolean;
  connected: {
    openai: boolean;
    gemini: boolean;
    anthropic: boolean;
  };
  local: {
    configured: boolean;
    preset: LocalLlmPreset;
    baseUrl: string;
    model: string;
    hasKey: boolean;
  };
}

export interface LlmPiiContext {
  fullName?: string;
  preferredName?: string;
  email?: string;
  phone?: string;
  location?: string;
  recipientName?: string;
  currentOffer?: string;
  targetComp?: string;
}

export interface StructuredAiResult<T> {
  data: T;
  providerUsed: ResolvedProvider;
  modelUsed: string;
  mode: 'llm' | 'deterministic-fallback';
  warnings: string[];
}

export interface ProviderConnectionTestResult {
  ok: boolean;
  provider: string;
  model: string;
  latencyMs: number;
  message: string;
  models?: string[];
}

export const DEFAULT_MODELS: Record<ResolvedProvider, string> = {
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  gemini: 'gemini-2.5-flash',
  local: '',
  deterministic: 'atelier-deterministic-v1',
};

export const PROVIDER_LABELS: Record<ExternalAiProvider, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Gemini',
};

export interface ResolvedCandidate {
  provider: ExternalAiProvider | 'local';
  model: string;
  apiKey: string;
  baseUrl?: string;
}

export interface ProviderContext {
  preferred: AIProvider;
  customModel: string;
  aiModels: ProviderModelMap;
  aiAutoFallback: boolean;
  privacyRedactPii: boolean;
  aiApplyMode: AIApplyMode;
  localLlmPreset: LocalLlmPreset;
  localLlmBaseUrl: string;
  localLlmModel: string;
  localLlmFastMode: boolean;
  localLlmKey: string | null;
  hasLocalLlmKey: boolean;
  keys: Record<ExternalAiProvider, string | null>;
}
