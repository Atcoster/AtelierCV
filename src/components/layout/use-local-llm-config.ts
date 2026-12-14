import * as React from 'react';
import type { LocalLlmPreset, UserSettings } from '@/types';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/ui';
import {
  type BusyMode,
  CUSTOM_MODEL,
  fetchLocalModelsRequest,
  patchLocalSettingsRequest,
  type StatusBanner,
  testLocalAiRequest,
} from './local-llm-api';

export function useLocalLlmConfig(
  settings: UserSettings | null,
  onSettingsUpdated: (settings: UserSettings) => void,
) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [preset, setPreset] = React.useState<LocalLlmPreset>(settings?.localLlmPreset ?? 'ollama');
  const [baseUrl, setBaseUrl] = React.useState(settings?.localLlmBaseUrl || 'http://localhost:11434');
  const [models, setModels] = React.useState<string[]>([]);
  const [modelSelect, setModelSelect] = React.useState(CUSTOM_MODEL);
  const [customModel, setCustomModel] = React.useState(
    settings?.localLlmModel || settings?.aiModels?.local || '',
  );
  const [apiKeyInput, setApiKeyInput] = React.useState('');
  const [busy, setBusy] = React.useState<BusyMode>(null);
  const [status, setStatus] = React.useState<StatusBanner | null>(null);
  const modelsRef = React.useRef<string[]>(models);
  modelsRef.current = models;
  const didAutoDiscoverRef = React.useRef(false);
  const discoverSeqRef = React.useRef(0);

  React.useEffect(() => {
    if (!settings) return;
    const saved = settings.localLlmModel?.trim() || settings.aiModels?.local?.trim() || '';
    setPreset(settings.localLlmPreset ?? 'ollama');
    setBaseUrl(settings.localLlmBaseUrl || 'http://localhost:11434');
    const inList = Boolean(saved && modelsRef.current.includes(saved));
    setModelSelect(inList ? saved : CUSTOM_MODEL);
    setCustomModel(inList ? '' : saved);
  }, [settings]);

  const effectiveModel = modelSelect === CUSTOM_MODEL ? customModel.trim() : modelSelect.trim();
  const isBusy = busy !== null;
  const localPatch = {
    localLlmPreset: preset,
    localLlmBaseUrl: baseUrl.trim(),
    localLlmModel: effectiveModel,
    aiModels: { local: effectiveModel },
    ...(apiKeyInput.trim() ? { localLlmKey: apiKeyInput.trim() } : {}),
  };

  const discoverModels = React.useCallback(
    async (opts: {
      targetPreset: LocalLlmPreset;
      targetUrl: string;
      preferredModel: string;
      silent: boolean;
    }) => {
      const trimmedUrl = opts.targetUrl.trim();
      if (!trimmedUrl) {
        if (!opts.silent) setStatus({ ok: false, message: t('aiBrain.localEnterUrlAndModel') });
        return;
      }
      const seq = ++discoverSeqRef.current;
      if (!opts.silent) { setBusy('fetch'); setStatus(null); }
      try {
        const { ok, data } = await fetchLocalModelsRequest(opts.targetPreset, trimmedUrl, apiKeyInput.trim());
        if (seq !== discoverSeqRef.current) return;
        if (!ok || !data.ok) {
          if (!opts.silent) setStatus({ ok: false, latencyMs: data.latencyMs, message: data.error || t('aiBrain.connectionTestFailed') });
          return;
        }
        const found = data.models ?? [];
        if (data.normalizedBaseUrl) setBaseUrl(data.normalizedBaseUrl);
        modelsRef.current = found;
        setModels(found);
        const preferred = opts.preferredModel.trim();
        if (found.length > 0) {
          if (preferred && found.includes(preferred)) {
            setModelSelect(preferred);
            setCustomModel('');
          } else if (preferred) {
            setModelSelect(CUSTOM_MODEL);
            setCustomModel(preferred);
          } else {
            setModelSelect(found[0]!);
            setCustomModel('');
          }
          if (!opts.silent) setStatus({ ok: true, latencyMs: data.latencyMs, message: t('aiBrain.localModelsFound', { count: found.length }) });
        } else {
          setModelSelect(CUSTOM_MODEL);
          if (!opts.silent) setStatus({ ok: true, latencyMs: data.latencyMs, message: t('aiBrain.localModelsNone') });
        }
      } catch {
        if (seq === discoverSeqRef.current && !opts.silent) setStatus({ ok: false, message: t('aiBrain.networkTestError') });
      } finally {
        if (seq === discoverSeqRef.current && !opts.silent) setBusy(null);
      }
    },
    [apiKeyInput, t],
  );

  React.useEffect(() => {
    if (didAutoDiscoverRef.current) return;
    didAutoDiscoverRef.current = true;
    const savedModel = settings?.localLlmModel?.trim() || settings?.aiModels?.local?.trim() || '';
    void discoverModels({ targetPreset: preset, targetUrl: baseUrl, preferredModel: savedModel, silent: true });
  }, [baseUrl, discoverModels, preset, settings]);

  const patchLocal = async (
    patch: Record<string, unknown>,
    mode: Exclude<BusyMode, null | 'fetch' | 'test'>,
    title: string,
    description?: string,
  ) => {
    setBusy(mode);
    setStatus(null);
    try {
      const { ok, data } = await patchLocalSettingsRequest(patch);
      if (!ok || !data.settings) throw new Error(data.error || t('aiBrain.saveSettingError'));
      onSettingsUpdated(data.settings);
      if (mode === 'save') setApiKeyInput('');
      setStatus({ ok: true, message: title });
      pushToast({ tone: 'success', title, description });
    } catch (err) {
      const message = err instanceof Error ? err.message : t('aiBrain.updateFailedDesc');
      setStatus({ ok: false, message });
      pushToast({ tone: 'error', title: t('aiBrain.updateFailedTitle'), description: message });
    } finally {
      setBusy(null);
    }
  };

  const handleTestAndActivate = async () => {
    const trimmedUrl = baseUrl.trim();
    if (!trimmedUrl) return setStatus({ ok: false, message: t('aiBrain.localEnterUrlAndModel') });
    setBusy('test');
    setStatus(null);
    try {
      const { ok, data } = await testLocalAiRequest({
        provider: 'local',
        localLlmPreset: preset,
        localLlmBaseUrl: trimmedUrl,
        model: effectiveModel || undefined,
        saveOnSuccess: true,
        setAsActive: true,
        ...(apiKeyInput.trim() ? { localLlmKey: apiKeyInput.trim() } : {}),
      });
      if (data.models?.length) { modelsRef.current = data.models; setModels(data.models); }
      if (!ok || !data.ok) {
        return setStatus({ ok: false, latencyMs: data.latencyMs, message: data.error || data.message || t('aiBrain.connectionTestFailed') });
      }
      if (data.settings) onSettingsUpdated(data.settings);
      setApiKeyInput('');
      const message = data.message || t('aiBrain.connectedSuccessfully');
      setStatus({ ok: true, latencyMs: data.latencyMs, message });
      pushToast({ tone: 'success', title: t('aiBrain.connectedToastTitle'), description: message });
    } catch {
      setStatus({ ok: false, message: t('aiBrain.networkTestError') });
    } finally {
      setBusy(null);
    }
  };

  return {
    preset, setPreset, baseUrl, setBaseUrl, models, modelSelect, setModelSelect,
    customModel, setCustomModel, apiKeyInput, setApiKeyInput, busy, isBusy,
    status, setStatus, effectiveModel, localPatch, discoverModels, patchLocal,
    handleTestAndActivate,
  };
}
