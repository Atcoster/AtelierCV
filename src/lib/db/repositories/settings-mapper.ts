import type { SQLOutputValue } from 'node:sqlite';
import {
  AIApplyModeSchema,
  AIProviderSchema,
  LocalLlmPresetSchema,
  PaperFormatSchema,
  ProviderModelMapSchema,
  ThemePreferenceSchema,
  type AIApplyMode,
  type AIProvider,
  type LocalLlmPreset,
  type PaperFormat,
  type ProviderModelMap,
  type ThemePreference,
  type UserSettings,
} from '@/types';
import { AppLocaleSchema, type AppLocale } from '@/lib/i18n/locales';
import { boolFromInt, type DbRow, optStr, str } from './helpers';

export const DEFAULT_LOCAL_LLM_URL = 'http://localhost:11434';
const MODEL_KEYS = ['openai', 'anthropic', 'gemini', 'local'] as const;

export interface UserSettingsUpdatePatch {
  theme?: ThemePreference;
  locale?: AppLocale;
  defaultPaperSize?: PaperFormat;
  aiProvider?: AIProvider;
  aiModel?: string;
  aiModels?: ProviderModelMap;
  aiAutoFallback?: boolean;
  aiApplyMode?: AIApplyMode;
  localLlmPreset?: LocalLlmPreset;
  localLlmBaseUrl?: string;
  localLlmModel?: string;
  localLlmFastMode?: boolean;
  openAiKey?: string | null;
  anthropicKey?: string | null;
  geminiKey?: string | null;
  localLlmKey?: string | null;
  privacyRedactPii?: boolean;
}

export function parseAiModels(raw: SQLOutputValue | undefined): ProviderModelMap {
  if (typeof raw !== 'string' || !raw.trim()) return {};
  try {
    const parsed = ProviderModelMapSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function mergeAiModels(existing: ProviderModelMap, incoming?: ProviderModelMap): ProviderModelMap {
  const merged: ProviderModelMap = { ...existing };
  if (!incoming) return merged;
  const parsed = ProviderModelMapSchema.parse(incoming);
  for (const key of MODEL_KEYS) {
    const val = parsed[key];
    if (val === undefined) continue;
    const trimmed = val.trim();
    if (trimmed) merged[key] = trimmed;
    else delete merged[key];
  }
  return merged;
}

export function resolveModelFields(
  existing: UserSettings,
  patch: UserSettingsUpdatePatch,
  provider: AIProvider,
): { aiModels: ProviderModelMap; aiModel: string; localLlmModel: string } {
  const aiModels = mergeAiModels(existing.aiModels, patch.aiModels);
  let aiModel = patch.aiModel !== undefined ? patch.aiModel.trim() : existing.aiModel;
  let localLlmModel = patch.localLlmModel !== undefined ? patch.localLlmModel.trim() : existing.localLlmModel;

  if (patch.localLlmModel !== undefined && patch.aiModels?.local === undefined) {
    if (localLlmModel) aiModels.local = localLlmModel;
    else delete aiModels.local;
  } else if (patch.aiModels?.local !== undefined && patch.localLlmModel === undefined) {
    localLlmModel = aiModels.local ?? '';
  }

  if (provider !== 'auto' && provider !== 'deterministic') {
    if (patch.aiModel !== undefined) {
      if (patch.aiModels?.[provider] === undefined) {
        if (aiModel) aiModels[provider] = aiModel;
        else delete aiModels[provider];
      }
      if (provider === 'local' && patch.localLlmModel === undefined) localLlmModel = aiModel;
    } else if (
      patch.aiModels?.[provider] !== undefined ||
      patch.aiProvider !== undefined ||
      (provider === 'local' && patch.localLlmModel !== undefined)
    ) {
      aiModel = aiModels[provider] ?? '';
    }
  }

  return { aiModels, aiModel, localLlmModel };
}

function safeEnum<T extends string>(
  schema: { safeParse: (v: unknown) => { success: boolean; data?: T } },
  val: SQLOutputValue | undefined,
  fallback: T,
): T {
  const res = schema.safeParse(str(val, fallback));
  return res.success && res.data !== undefined ? res.data : fallback;
}

export function mapSettingsRow(row: DbRow): UserSettings {
  return {
    userId: str(row.user_id),
    theme: safeEnum(ThemePreferenceSchema, row.theme, 'light'),
    locale: safeEnum(AppLocaleSchema, row.locale, 'en'),
    defaultPaperSize: safeEnum(PaperFormatSchema, row.default_paper_size, 'A4'),
    aiProvider: safeEnum(AIProviderSchema, row.ai_provider, 'auto'),
    aiModel: str(row.ai_model),
    aiModels: parseAiModels(row.ai_models_json),
    aiAutoFallback: row.ai_auto_fallback == null ? true : boolFromInt(row.ai_auto_fallback),
    aiApplyMode: safeEnum(AIApplyModeSchema, row.ai_apply_mode, 'review'),
    localLlmPreset: safeEnum(LocalLlmPresetSchema, row.local_llm_preset, 'ollama'),
    localLlmBaseUrl: str(row.local_llm_base_url, DEFAULT_LOCAL_LLM_URL) || DEFAULT_LOCAL_LLM_URL,
    localLlmModel: str(row.local_llm_model),
    localLlmFastMode: row.local_llm_fast_mode == null ? false : boolFromInt(row.local_llm_fast_mode),
    hasOpenAiKey: Boolean(optStr(row.encrypted_openai_key)),
    hasAnthropicKey: Boolean(optStr(row.encrypted_anthropic_key)),
    hasGeminiKey: Boolean(optStr(row.encrypted_gemini_key)),
    hasLocalLlmKey: Boolean(optStr(row.encrypted_local_llm_key)),
    privacyRedactPii: boolFromInt(row.privacy_redact_pii),
    updatedAt: str(row.updated_at),
  };
}
