import * as React from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { UserSettings } from '@/types';
import { useI18n } from '@/lib/i18n';
import { Button, Dialog, ErrorBanner, Skeleton } from '@/components/ui';
import {
  type AIModelPresetMap,
  dispatchAiSettingsUpdated,
  FALLBACK_AI_MODEL_PRESETS,
} from './ai-engine-utils';
import { AiProviderWorkspace } from './ai-provider-workspace';

export * from './ai-engine-utils';

export interface AiBrainModalProps {
  open: boolean;
  onClose: () => void;
  onSettingsUpdated?: (settings: UserSettings) => void;
}

export function AiBrainModal({ open, onClose, onSettingsUpdated }: AiBrainModalProps) {
  const { t } = useI18n();
  const [settings, setSettings] = React.useState<UserSettings | null>(null);
  const [presets, setPresets] = React.useState<AIModelPresetMap>(FALLBACK_AI_MODEL_PRESETS);
  const [loading, setLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const loadSettings = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/settings');
      const data = (await res.json().catch(() => ({}))) as {
        settings?: UserSettings;
        presets?: AIModelPresetMap;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        throw new Error(data.error || t('aiBrain.loadErrorFallback'));
      }
      setSettings(data.settings);
      if (data.presets) setPresets(data.presets);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t('aiBrain.unableToLoad'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    if (!open) return;
    void loadSettings();
  }, [open, loadSettings]);

  const handleUpdated = React.useCallback(
    (next: UserSettings) => {
      setSettings(next);
      onSettingsUpdated?.(next);
      dispatchAiSettingsUpdated(next);
    },
    [onSettingsUpdated],
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('aiBrain.title')}
      description={t('aiBrain.description')}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <Link
            to="/settings"
            onClick={onClose}
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-[var(--accent-fg)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <span>{t('aiBrain.openFullSettings')}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Button variant="secondary" onClick={onClose}>
            {t('common.done')}
          </Button>
        </div>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" rounded="lg" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Skeleton className="h-[72px] w-full" rounded="lg" />
            <Skeleton className="h-[72px] w-full" rounded="lg" />
            <Skeleton className="h-[72px] w-full" rounded="lg" />
            <Skeleton className="h-[72px] w-full" rounded="lg" />
          </div>
          <Skeleton className="h-44 w-full" rounded="lg" />
          <Skeleton className="h-24 w-full" rounded="lg" />
        </div>
      ) : loadError ? (
        <ErrorBanner title={t('aiBrain.loadErrorTitle')} message={loadError} onRetry={() => void loadSettings()} />
      ) : (
        <AiProviderWorkspace settings={settings} presets={presets} onSettingsUpdated={handleUpdated} compact />
      )}
    </Dialog>
  );
}
