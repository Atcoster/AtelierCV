import type { AIApplyMode, UserSettings } from '@/types';
import { getCachedMessages, translateClientMessage, type AppLocale } from '@/lib/i18n';

export const AI_SETTINGS_UPDATED_EVENT = 'atelier:ai-settings-updated';

export type ExternalAiProviderId = 'gemini' | 'anthropic' | 'openai';
export type AiBrainProviderCardId = ExternalAiProviderId | 'local' | 'deterministic';

export interface AIModelPresetItem {
  id: string;
  label: string;
  tier: 'fast' | 'balanced' | 'flagship';
  recommended?: boolean;
}

export type AIModelPresetMap = Record<ExternalAiProviderId, AIModelPresetItem[]>;

export const FALLBACK_AI_MODEL_PRESETS: AIModelPresetMap = {
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o mini', tier: 'fast', recommended: true },
    { id: 'gpt-4o', label: 'GPT-4o', tier: 'flagship' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini', tier: 'balanced' },
  ],
  gemini: [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', tier: 'fast', recommended: true },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', tier: 'flagship' },
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', tier: 'balanced' },
  ],
  anthropic: [
    { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku', tier: 'fast', recommended: true },
    { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4', tier: 'flagship' },
    { id: 'claude-3-5-sonnet-latest', label: 'Claude 3.5 Sonnet', tier: 'balanced' },
  ],
};

export interface ActiveAiEngineSummary {
  provider: AiBrainProviderCardId;
  shortLabel: string;
  fullLabel: string;
  activeModel: string;
  isExternal: boolean;
  connectedCount: number;
  aiApplyMode: AIApplyMode;
}

export function dispatchAiSettingsUpdated(settings?: UserSettings): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<UserSettings | undefined>(AI_SETTINGS_UPDATED_EVENT, { detail: settings }),
  );
}

export function hasStoredKeyFor(settings: UserSettings | null, provider: ExternalAiProviderId): boolean {
  if (!settings) return false;
  if (provider === 'gemini') return Boolean(settings.hasGeminiKey);
  if (provider === 'anthropic') return Boolean(settings.hasAnthropicKey);
  return Boolean(settings.hasOpenAiKey);
}

export function hasLocalLlmConfigured(settings: UserSettings | null): boolean {
  if (!settings) return false;
  const model = settings.localLlmModel?.trim() || settings.aiModels?.local?.trim() || '';
  return Boolean(settings.localLlmBaseUrl?.trim() && model);
}

export function getDefaultModelFor(presets: AIModelPresetMap, provider: ExternalAiProviderId): string {
  const list = presets[provider] ?? FALLBACK_AI_MODEL_PRESETS[provider];
  return list.find((p) => p.recommended)?.id ?? list[0]?.id ?? '';
}

export function isModelForProvider(provider: ExternalAiProviderId, model: string): boolean {
  const lower = model.trim().toLowerCase();
  if (!lower) return false;
  if (provider === 'openai') return !lower.startsWith('claude-') && !lower.startsWith('gemini-');
  if (provider === 'anthropic') {
    return !lower.startsWith('gpt-') && !lower.startsWith('o1') && !lower.startsWith('o3') && !lower.startsWith('o4') && !lower.startsWith('gemini-');
  }
  return !lower.startsWith('gpt-') && !lower.startsWith('o1') && !lower.startsWith('o3') && !lower.startsWith('o4') && !lower.startsWith('claude-');
}

export function getSavedModelForCloud(settings: UserSettings | null, provider: ExternalAiProviderId): string {
  const mapped = settings?.aiModels?.[provider]?.trim() ?? '';
  if (mapped) return mapped;
  const legacy = settings?.aiModel?.trim() ?? '';
  return legacy && isModelForProvider(provider, legacy) ? legacy : '';
}

export function resolveActiveAiEngine(settings: UserSettings | null, locale: AppLocale = 'en'): ActiveAiEngineSummary {
  const catalog = getCachedMessages(locale);
  const ai = catalog.aiBrain;

  if (!settings) {
    return {
      provider: 'deterministic',
      shortLabel: ai.providerLocalShort,
      fullLabel: ai.providerLocalName,
      activeModel: '',
      isExternal: false,
      connectedCount: 0,
      aiApplyMode: 'review',
    };
  }

  const connectedCount =
    Number(Boolean(settings.hasGeminiKey)) +
    Number(Boolean(settings.hasAnthropicKey)) +
    Number(Boolean(settings.hasOpenAiKey));
  const aiApplyMode: AIApplyMode = settings.aiApplyMode ?? 'review';

  const makeCloud = (provider: ExternalAiProviderId, shortLabel: string, fullLabel: string): ActiveAiEngineSummary => ({
    provider,
    shortLabel,
    fullLabel,
    activeModel: getSavedModelForCloud(settings, provider) || getDefaultModelFor(FALLBACK_AI_MODEL_PRESETS, provider),
    isExternal: true,
    connectedCount,
    aiApplyMode,
  });

  const makeLocalLlm = (): ActiveAiEngineSummary => ({
    provider: 'local',
    shortLabel: translateClientMessage(catalog, 'aiBrain.providerLocalLlmShort'),
    fullLabel: translateClientMessage(catalog, 'aiBrain.providerLocalLlmName'),
    activeModel: settings.localLlmModel?.trim() || settings.aiModels?.local?.trim() || '',
    isExternal: true,
    connectedCount,
    aiApplyMode,
  });

  if (settings.aiProvider === 'deterministic') {
    return { provider: 'deterministic', shortLabel: ai.providerLocalShort, fullLabel: ai.providerLocalName, activeModel: '', isExternal: false, connectedCount, aiApplyMode };
  }
  if (settings.aiProvider === 'local' && hasLocalLlmConfigured(settings)) return makeLocalLlm();
  if (settings.aiProvider === 'gemini' && settings.hasGeminiKey) return makeCloud('gemini', ai.providerGeminiShort, ai.providerGeminiName);
  if (settings.aiProvider === 'anthropic' && settings.hasAnthropicKey) return makeCloud('anthropic', ai.providerAnthropicShort, ai.providerAnthropicName);
  if (settings.aiProvider === 'openai' && settings.hasOpenAiKey) return makeCloud('openai', ai.providerOpenaiShort, ai.providerOpenaiName);

  if (settings.aiProvider === 'auto') {
    if (settings.hasGeminiKey) return makeCloud('gemini', ai.providerGeminiShort, ai.providerGeminiName);
    if (settings.hasOpenAiKey) return makeCloud('openai', ai.providerOpenaiShort, ai.providerOpenaiName);
    if (settings.hasAnthropicKey) return makeCloud('anthropic', ai.providerAnthropicShort, ai.providerAnthropicName);
    if (hasLocalLlmConfigured(settings)) return makeLocalLlm();
  }

  return { provider: 'deterministic', shortLabel: ai.providerLocalShort, fullLabel: ai.providerLocalName, activeModel: '', isExternal: false, connectedCount, aiApplyMode };
}
