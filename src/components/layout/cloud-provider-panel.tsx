import * as React from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Trash2, Zap } from 'lucide-react';
import type { UserSettings } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Button, ConfirmDialog, Input, Select, useToast } from '@/components/ui';
import {
  type AIModelPresetMap,
  type ExternalAiProviderId,
  getDefaultModelFor,
  getSavedModelForCloud,
  hasStoredKeyFor,
  isModelForProvider,
} from './ai-engine-utils';

const CUSTOM_MODEL = '__custom__';

interface CloudProviderPanelProps {
  provider: ExternalAiProviderId;
  name: string;
  shortName: string;
  keyPlaceholder: string;
  isActive: boolean;
  connectedCount: number;
  settings: UserSettings | null;
  presets: AIModelPresetMap;
  savingPreference: boolean;
  onPatchSettings: (patch: Record<string, unknown>, toast?: { title: string; description?: string }) => Promise<UserSettings | null>;
  onSettingsUpdated: (settings: UserSettings) => void;
}

export function CloudProviderPanel({
  provider,
  name,
  shortName,
  keyPlaceholder,
  isActive,
  connectedCount,
  settings,
  presets,
  savingPreference,
  onPatchSettings,
  onSettingsUpdated,
}: CloudProviderPanelProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [apiKeyInput, setApiKeyInput] = React.useState('');
  const [modelSelectValue, setModelSelectValue] = React.useState('');
  const [customModelInput, setCustomModelInput] = React.useState('');
  const [testing, setTesting] = React.useState(false);
  const [testResult, setTestResult] = React.useState<{ ok: boolean; latencyMs: number; message: string } | null>(null);
  const [removeConfirmOpen, setRemoveConfirmOpen] = React.useState(false);
  const [removingKey, setRemovingKey] = React.useState(false);

  const storedKeyExists = hasStoredKeyFor(settings, provider);
  const savedModel = getSavedModelForCloud(settings, provider);
  const providerPresets = React.useMemo(() => presets[provider] ?? [], [presets, provider]);

  React.useEffect(() => {
    setApiKeyInput('');
    setTestResult(null);
  }, [provider]);

  React.useEffect(() => {
    const initial = savedModel && isModelForProvider(provider, savedModel) ? savedModel : getDefaultModelFor(presets, provider);
    const matches = providerPresets.some((p) => p.id === initial);
    setModelSelectValue(matches ? initial : initial ? CUSTOM_MODEL : getDefaultModelFor(presets, provider));
    setCustomModelInput(matches ? '' : initial);
  }, [provider, savedModel, presets, providerPresets]);

  const effectiveModel = modelSelectValue === CUSTOM_MODEL ? customModelInput.trim() : modelSelectValue.trim();

  const handleTestAndConnect = async (event: React.FormEvent) => {
    event.preventDefault();
    if (testing) return;
    const trimmedKey = apiKeyInput.trim();
    if (!trimmedKey && !storedKeyExists) {
      setTestResult({ ok: false, latencyMs: 0, message: t('aiBrain.pasteKeyPrompt') });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/settings/test-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, model: effectiveModel || undefined, saveOnSuccess: true, setAsActive: true, ...(trimmedKey ? { apiKey: trimmedKey } : {}) }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; latencyMs?: number; message?: string; error?: string; settings?: UserSettings };
      if (!res.ok) {
        setTestResult({ ok: false, latencyMs: 0, message: data.error || data.message || t('aiBrain.connectionTestFailed') });
        return;
      }
      const nextOk = Boolean(data.ok);
      const message = data.message || (nextOk ? t('aiBrain.connectedSuccessfully') : t('aiBrain.providerRejected'));
      setTestResult({ ok: nextOk, latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : 0, message });
      if (nextOk) {
        setApiKeyInput('');
        if (data.settings) onSettingsUpdated(data.settings);
        pushToast({ tone: 'success', title: t('aiBrain.connectedToastTitle'), description: message });
      }
    } catch {
      setTestResult({ ok: false, latencyMs: 0, message: t('aiBrain.networkTestError') });
    } finally {
      setTesting(false);
    }
  };

  const handleRemoveKey = async () => {
    if (removingKey) return;
    setRemovingKey(true);
    try {
      const keyField = provider === 'openai' ? 'openAiKey' : provider === 'gemini' ? 'geminiKey' : 'anthropicKey';
      const patch: Record<string, unknown> = { [keyField]: null };
      if (settings?.aiProvider === provider) patch.aiProvider = 'auto';
      const updated = await onPatchSettings(patch, { title: t('aiBrain.keyRemovedTitle'), description: t('aiBrain.keyRemovedDesc', { provider: name }) });
      if (updated) {
        setApiKeyInput('');
        setTestResult(null);
        setRemoveConfirmOpen(false);
      }
    } finally {
      setRemovingKey(false);
    }
  };

  return (
    <>
      <form onSubmit={handleTestAndConnect} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <KeyRound className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
            <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">{name}</h3>
          </div>
          {storedKeyExists && (
            <Button variant="outline" size="sm" disabled={testing || removingKey} onClick={() => setRemoveConfirmOpen(true)} leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}>
              {t('aiBrain.removeKey')}
            </Button>
          )}
        </div>

        <Input label={t('aiBrain.apiKeyLabel', { provider: shortName })} type="password" autoComplete="off" spellCheck={false} placeholder={storedKeyExists ? t('aiBrain.savedKeyPlaceholder') : keyPlaceholder} value={apiKeyInput} onChange={(e) => setApiKeyInput(e.target.value)} hint={storedKeyExists ? t('aiBrain.savedKeyHint') : t('aiBrain.newKeyHint')} />

        <div className={cn('grid grid-cols-1 gap-3', modelSelectValue === CUSTOM_MODEL && 'sm:grid-cols-2')}>
          <Select label={t('aiBrain.modelLabel')} value={modelSelectValue} onChange={(e) => setModelSelectValue(e.target.value)} options={[...providerPresets.map((p) => ({ value: p.id, label: p.recommended ? `${p.label} · ${t('aiBrain.recommendedSuffix')}` : p.label })), { value: CUSTOM_MODEL, label: t('aiBrain.customModelOption') }]} />
          {modelSelectValue === CUSTOM_MODEL && <Input label={t('aiBrain.customModelLabel')} placeholder={getDefaultModelFor(presets, provider)} value={customModelInput} onChange={(e) => setCustomModelInput(e.target.value)} />}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="primary" loading={testing} disabled={testing || (!storedKeyExists && !apiKeyInput.trim())} leftIcon={<Zap className="h-4 w-4" aria-hidden="true" />}>
              {testing ? t('aiBrain.testingConnection') : storedKeyExists && !apiKeyInput.trim() ? t('aiBrain.testAndActivate', { provider: shortName }) : t('aiBrain.testAndConnect')}
            </Button>
            {storedKeyExists && !isActive && (
              <Button variant="secondary" disabled={testing || savingPreference} loading={savingPreference} onClick={() => {
                const targetModel = effectiveModel || getDefaultModelFor(presets, provider);
                void onPatchSettings({ aiProvider: provider, aiModels: { [provider]: targetModel }, aiModel: targetModel }, { title: t('aiBrain.activatedTitle'), description: t('aiBrain.activatedDesc', { provider: shortName, model: targetModel }) });
              }}>
                {t('aiBrain.useAsActive')}
              </Button>
            )}
          </div>
          {connectedCount > 1 && settings?.aiProvider !== 'auto' && (
            <Button variant="ghost" size="sm" disabled={testing || savingPreference} onClick={() => void onPatchSettings({ aiProvider: 'auto' }, { title: t('aiBrain.autoFallbackEnabledTitle'), description: t('aiBrain.autoFallbackEnabledDesc') })}>
              {t('aiBrain.useAutoFallback')}
            </Button>
          )}
        </div>

        {testResult && (
          <div role={testResult.ok ? 'status' : 'alert'} className={cn('flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5 text-[13px]', testResult.ok ? 'border-[var(--semantic-success)]/30 bg-[var(--semantic-success-bg)] text-[var(--ink-primary)]' : 'border-[var(--semantic-danger)]/35 bg-[var(--semantic-danger-bg)] text-[var(--ink-primary)]')}>
            <div className="flex items-start gap-2 min-w-0">
              {testResult.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--semantic-success)] mt-0.5" aria-hidden="true" /> : <AlertCircle className="h-4 w-4 shrink-0 text-[var(--semantic-danger)] mt-0.5" aria-hidden="true" />}
              <span className="min-w-0 break-words leading-snug">{testResult.message}</span>
            </div>
            {testResult.latencyMs > 0 && <span className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums">{testResult.latencyMs} ms</span>}
          </div>
        )}
      </form>

      <ConfirmDialog open={removeConfirmOpen} onClose={() => !removingKey && setRemoveConfirmOpen(false)} onConfirm={() => void handleRemoveKey()} title={t('aiBrain.removeConfirmTitle', { provider: shortName })} description={t('aiBrain.removeConfirmDesc', { provider: name })} confirmLabel={t('aiBrain.removeKey')} destructive loading={removingKey} />
    </>
  );
}
