import * as React from 'react';
import { CheckCircle2, Cpu, Server, ShieldCheck, Sparkles } from 'lucide-react';
import type { UserSettings } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Badge, Button, useToast } from '@/components/ui';
import {
  type AIModelPresetMap,
  type AiBrainProviderCardId,
  hasLocalLlmConfigured,
  hasStoredKeyFor,
  resolveActiveAiEngine,
} from './ai-engine-utils';
import { AiBehaviorControls } from './ai-behavior-controls';
import { CloudProviderPanel } from './cloud-provider-panel';
import { LocalLlmConfigPanel } from './local-llm-config-panel';
import { PrivacyReceiptBanner } from './privacy-receipt-banner';

export interface AiProviderWorkspaceProps {
  settings: UserSettings | null;
  presets: AIModelPresetMap;
  onSettingsUpdated: (next: UserSettings) => void;
  compact?: boolean;
}

export function AiProviderWorkspace({
  settings,
  presets,
  onSettingsUpdated,
  compact = false,
}: AiProviderWorkspaceProps) {
  const { locale, messages, t } = useI18n();
  const { pushToast } = useToast();
  const activeEngine = resolveActiveAiEngine(settings, locale);

  const [selectedProvider, setSelectedProvider] = React.useState<AiBrainProviderCardId>(() => activeEngine.provider);
  const [savingPreference, setSavingPreference] = React.useState(false);
  const prevActiveProviderRef = React.useRef<AiBrainProviderCardId>(activeEngine.provider);

  React.useEffect(() => {
    if (prevActiveProviderRef.current !== activeEngine.provider) {
      prevActiveProviderRef.current = activeEngine.provider;
      setSelectedProvider(activeEngine.provider);
    }
  }, [activeEngine.provider]);

  const patchSettings = React.useCallback(
    async (patch: Record<string, unknown>, toast?: { title: string; description?: string }): Promise<UserSettings | null> => {
      setSavingPreference(true);
      try {
        const res = await fetch('/api/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = (await res.json().catch(() => ({}))) as { settings?: UserSettings; error?: string };
        if (!res.ok || !data.settings) throw new Error(data.error || t('aiBrain.saveSettingError'));
        onSettingsUpdated(data.settings);
        if (toast) pushToast({ tone: 'success', title: toast.title, description: toast.description });
        return data.settings;
      } catch (err) {
        pushToast({ tone: 'error', title: t('aiBrain.updateFailedTitle'), description: err instanceof Error ? err.message : t('aiBrain.updateFailedDesc') });
        return null;
      } finally {
        setSavingPreference(false);
      }
    },
    [onSettingsUpdated, pushToast, t],
  );

  const cards = React.useMemo(
    () => [
      { id: 'gemini' as const, name: messages.aiBrain.providerGeminiName, shortName: messages.aiBrain.providerGeminiShort, tagline: messages.aiBrain.providerGeminiTagline, keyPlaceholder: 'AIza...' },
      { id: 'anthropic' as const, name: messages.aiBrain.providerAnthropicName, shortName: messages.aiBrain.providerAnthropicShort, tagline: messages.aiBrain.providerAnthropicTagline, keyPlaceholder: 'sk-ant-...' },
      { id: 'openai' as const, name: messages.aiBrain.providerOpenaiName, shortName: messages.aiBrain.providerOpenaiShort, tagline: messages.aiBrain.providerOpenaiTagline, keyPlaceholder: 'sk-...' },
      { id: 'local' as const, name: t('aiBrain.providerLocalLlmName'), shortName: t('aiBrain.providerLocalLlmShort'), tagline: t('aiBrain.providerLocalLlmTagline'), keyPlaceholder: '' },
      { id: 'deterministic' as const, name: messages.aiBrain.providerLocalName, shortName: messages.aiBrain.providerLocalShort, tagline: messages.aiBrain.providerLocalTagline, keyPlaceholder: '' },
    ],
    [messages.aiBrain, t],
  );

  const selectedCard = cards.find((c) => c.id === selectedProvider) ?? cards[0]!;

  return (
    <div className={cn(compact ? 'space-y-4' : 'space-y-5')}>
      <PrivacyReceiptBanner settings={settings} activeEngine={activeEngine} />

      <div className="space-y-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">{t('aiBrain.chooseProvider')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {cards.map((card) => {
            const isSelected = selectedProvider === card.id;
            const isActive = activeEngine.provider === card.id;
            const isConnected = card.id === 'deterministic' ? true : card.id === 'local' ? hasLocalLlmConfigured(settings) : hasStoredKeyFor(settings, card.id);
            const CardIcon = card.id === 'deterministic' ? Cpu : card.id === 'local' ? Server : Sparkles;

            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedProvider(card.id)}
                className={cn(
                  'flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                  card.id === 'deterministic' && 'sm:col-span-2',
                  isSelected ? 'border-[var(--accent)] bg-[var(--accent-tint)]/60' : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] hover:border-[var(--border-strong)]',
                )}
              >
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-semibold text-[var(--ink-primary)]">
                    <CardIcon className={cn('h-3.5 w-3.5 shrink-0', card.id === 'deterministic' ? 'text-[var(--ink-secondary)]' : 'text-[var(--accent-fg)]')} aria-hidden="true" />
                    <span className="truncate">{card.name}</span>
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isActive && <Badge tone="success">{t('aiBrain.badgeActive')}</Badge>}
                    {card.id === 'deterministic' ? <Badge tone="neutral">{t('aiBrain.badgeLocal')}</Badge> : isConnected ? !isActive && <Badge tone="accent">{t('aiBrain.badgeConnected')}</Badge> : <Badge tone="neutral">{t('aiBrain.badgeNotSet')}</Badge>}
                  </div>
                </div>
                <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">{card.tagline}</p>
              </button>
            );
          })}
        </div>
      </div>

      {selectedProvider === 'deterministic' ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-fg)] mt-0.5" aria-hidden="true" />
            <div className="min-w-0 space-y-1">
              <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t('aiBrain.localEngineTitle')}</p>
              <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">{t('aiBrain.localEngineDesc')}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {settings?.aiProvider !== 'deterministic' ? (
              <Button variant="secondary" size="sm" loading={savingPreference} onClick={() => void patchSettings({ aiProvider: 'deterministic' }, { title: t('aiBrain.switchedToLocalTitle'), description: t('aiBrain.switchedToLocalDesc') })}>
                {t('aiBrain.useLocalOnly')}
              </Button>
            ) : (
              <>
                <Badge tone="success"><CheckCircle2 className="h-3 w-3" aria-hidden="true" />{t('aiBrain.localOnlyActive')}</Badge>
                {activeEngine.connectedCount > 0 && (
                  <Button variant="outline" size="sm" loading={savingPreference} onClick={() => void patchSettings({ aiProvider: 'auto' }, { title: t('aiBrain.switchedToAutoTitle'), description: t('aiBrain.switchedToAutoDesc') })}>
                    {t('aiBrain.enableAutoFallback')}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      ) : selectedProvider === 'local' ? (
        <LocalLlmConfigPanel settings={settings} isActive={activeEngine.provider === 'local'} onSettingsUpdated={onSettingsUpdated} compact={compact} />
      ) : (
        <CloudProviderPanel
          provider={selectedProvider}
          name={selectedCard.name}
          shortName={selectedCard.shortName}
          keyPlaceholder={selectedCard.keyPlaceholder}
          isActive={activeEngine.provider === selectedProvider}
          connectedCount={activeEngine.connectedCount}
          settings={settings}
          presets={presets}
          savingPreference={savingPreference}
          onPatchSettings={patchSettings}
          onSettingsUpdated={onSettingsUpdated}
        />
      )}

      <AiBehaviorControls settings={settings} activeApplyMode={activeEngine.aiApplyMode} savingPreference={savingPreference} onPatchSettings={patchSettings} />
    </div>
  );
}
