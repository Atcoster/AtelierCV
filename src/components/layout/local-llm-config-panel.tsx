import * as React from 'react';
import { RefreshCw, Save, Server, Trash2, Zap } from 'lucide-react';
import type { UserSettings } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Badge, Button, ConfirmDialog, Input, Select, Switch } from '@/components/ui';
import { CUSTOM_MODEL } from './local-llm-api';
import { LocalLlmPresetSelector, LocalLlmStatusBanner } from './local-llm-subcomponents';
import { useLocalLlmConfig } from './use-local-llm-config';

export interface LocalLlmConfigPanelProps {
  settings: UserSettings | null;
  isActive?: boolean;
  onSettingsUpdated: (settings: UserSettings) => void;
  compact?: boolean;
}

export function LocalLlmConfigPanel({
  settings,
  isActive = false,
  onSettingsUpdated,
  compact = false,
}: LocalLlmConfigPanelProps) {
  const { t } = useI18n();
  const cfg = useLocalLlmConfig(settings, onSettingsUpdated);
  const [removeConfirmOpen, setRemoveConfirmOpen] = React.useState(false);

  return (
    <div
      className={cn(
        'rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] space-y-3.5',
        compact ? 'p-4' : 'p-4 sm:p-5',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Server className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
          <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            {t('aiBrain.providerLocalLlmName')}
          </h3>
          {(isActive || settings?.aiProvider === 'local') && (
            <Badge tone="success">{t('aiBrain.badgeActive')}</Badge>
          )}
        </div>
        {settings?.hasLocalLlmKey && (
          <Button
            variant="outline"
            size="sm"
            loading={cfg.busy === 'clearKey'}
            disabled={cfg.isBusy}
            leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => setRemoveConfirmOpen(true)}
          >
            {t('aiBrain.localClearKey')}
          </Button>
        )}
      </div>

      <LocalLlmPresetSelector
        preset={cfg.preset}
        baseUrl={cfg.baseUrl}
        onSelectPreset={(nextPreset, nextUrl) => {
          cfg.setPreset(nextPreset);
          cfg.setBaseUrl(nextUrl);
          cfg.setStatus(null);
          void cfg.discoverModels({
            targetPreset: nextPreset,
            targetUrl: nextUrl,
            preferredModel: '',
            silent: true,
          });
        }}
      />

      <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
        <div className="flex-1 min-w-0">
          <Input
            label={t('aiBrain.localBaseUrlLabel')}
            hint={t('aiBrain.localBaseUrlHint')}
            value={cfg.baseUrl}
            onChange={(e) => cfg.setBaseUrl(e.target.value)}
            placeholder="http://localhost:11434"
            spellCheck={false}
          />
        </div>
        <Button
          variant="secondary"
          size="md"
          loading={cfg.busy === 'fetch'}
          disabled={cfg.isBusy || !cfg.baseUrl.trim()}
          className="sm:mb-[22px] shrink-0"
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          onClick={() =>
            void cfg.discoverModels({
              targetPreset: cfg.preset,
              targetUrl: cfg.baseUrl,
              preferredModel: cfg.effectiveModel,
              silent: false,
            })
          }
        >
          {cfg.busy === 'fetch' ? t('aiBrain.localFetchingModels') : t('aiBrain.localFetchModels')}
        </Button>
      </div>

      <div className={cn('grid grid-cols-1 gap-3', cfg.modelSelect === CUSTOM_MODEL && 'sm:grid-cols-2')}>
        <Select
          label={t('aiBrain.localModelDropdownLabel')}
          hint={t('aiBrain.localModelSpeedHint')}
          value={cfg.modelSelect}
          onChange={(e) => cfg.setModelSelect(e.target.value)}
          options={[
            ...cfg.models.map((id) => ({ value: id, label: id })),
            { value: CUSTOM_MODEL, label: t('aiBrain.customModelOption') },
          ]}
        />
        {cfg.modelSelect === CUSTOM_MODEL && (
          <Input
            label={t('aiBrain.customModelLabel')}
            value={cfg.customModel}
            onChange={(e) => cfg.setCustomModel(e.target.value)}
            placeholder={t('aiBrain.localModelPlaceholder')}
            spellCheck={false}
          />
        )}
      </div>

      <Input
        label={t('aiBrain.localOptionalKeyLabel')}
        hint={t('aiBrain.localOptionalKeyHint')}
        type="password"
        autoComplete="off"
        spellCheck={false}
        value={cfg.apiKeyInput}
        onChange={(e) => cfg.setApiKeyInput(e.target.value)}
        placeholder={settings?.hasLocalLlmKey ? t('aiBrain.savedKeyPlaceholder') : 'sk-local-...'}
      />

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-3.5 py-3">
        <Switch
          checked={settings?.localLlmFastMode ?? false}
          disabled={cfg.isBusy}
          onCheckedChange={(checked) =>
            void cfg.patchLocal(
              { localLlmFastMode: checked },
              'fastMode',
              checked ? t('aiBrain.localFastModeOnTitle') : t('aiBrain.localFastModeOffTitle'),
            )
          }
          label={t('aiBrain.localFastModeLabel')}
          description={t('aiBrain.localFastModeDesc')}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <Button
          variant="primary"
          loading={cfg.busy === 'test'}
          disabled={cfg.isBusy || !cfg.baseUrl.trim()}
          leftIcon={<Zap className="h-4 w-4" aria-hidden="true" />}
          onClick={() => void cfg.handleTestAndActivate()}
        >
          {cfg.busy === 'test' ? t('aiBrain.testingConnection') : t('aiBrain.localTestAndUse')}
        </Button>
        <Button
          variant="secondary"
          loading={cfg.busy === 'save'}
          disabled={cfg.isBusy || !cfg.baseUrl.trim()}
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
          onClick={() => void cfg.patchLocal(cfg.localPatch, 'save', t('aiBrain.localUrlSavedTitle'))}
        >
          {t('aiBrain.localSaveSettings')}
        </Button>
      </div>

      {cfg.status && <LocalLlmStatusBanner status={cfg.status} />}
      <ConfirmDialog
        open={removeConfirmOpen}
        onClose={() => cfg.busy !== 'clearKey' && setRemoveConfirmOpen(false)}
        onConfirm={async () => {
          await cfg.patchLocal({ localLlmKey: null }, 'clearKey', t('aiBrain.keyRemovedTitle'), t('aiBrain.keyRemovedDesc', { provider: t('aiBrain.providerLocalLlmShort') }));
          setRemoveConfirmOpen(false);
        }}
        title={t('aiBrain.removeConfirmTitle', { provider: t('aiBrain.providerLocalLlmShort') })}
        description={t('aiBrain.removeConfirmDesc', { provider: t('aiBrain.providerLocalLlmName') })}
        confirmLabel={t('aiBrain.localClearKey')}
        destructive
        loading={cfg.busy === 'clearKey'}
      />
    </div>
  );
}
