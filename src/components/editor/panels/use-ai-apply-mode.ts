import * as React from 'react';
import {
  AI_SETTINGS_UPDATED_EVENT,
  dispatchAiSettingsUpdated,
} from '@/components/layout/ai-brain-modal';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AIApplyMode, UserSettings } from '@/types';

/**
 * Manage synchronized AI apply mode ('review' vs 'autopilot') with user settings.
 */
export function useAiApplyMode() {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [aiApplyMode, setAiApplyMode] = React.useState<AIApplyMode>('review');
  const [savingMode, setSavingMode] = React.useState(false);

  const loadAiMode = React.useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (!res.ok) return;
      const data = (await res.json().catch(() => ({}))) as {
        settings?: UserSettings;
      };
      if (data.settings?.aiApplyMode) {
        setAiApplyMode(data.settings.aiApplyMode);
      }
    } catch {
      // Non-fatal: defaults safely to 'review'
    }
  }, []);

  React.useEffect(() => {
    void loadAiMode();
  }, [loadAiMode]);

  React.useEffect(() => {
    const onSettingsUpdated = (event: Event) => {
      const custom = event as CustomEvent<UserSettings | undefined>;
      if (custom.detail?.aiApplyMode) {
        setAiApplyMode(custom.detail.aiApplyMode);
      } else {
        void loadAiMode();
      }
    };
    window.addEventListener(AI_SETTINGS_UPDATED_EVENT, onSettingsUpdated);
    return () => {
      window.removeEventListener(AI_SETTINGS_UPDATED_EVENT, onSettingsUpdated);
    };
  }, [loadAiMode]);

  const handleToggleApplyMode = async (nextMode: AIApplyMode) => {
    if (savingMode || aiApplyMode === nextMode) return;
    const prevMode = aiApplyMode;
    setAiApplyMode(nextMode);
    setSavingMode(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aiApplyMode: nextMode }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        settings?: UserSettings;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        throw new Error(data.error || t('editor.aiModeSaveFailed'));
      }
      dispatchAiSettingsUpdated(data.settings);
    } catch (err) {
      setAiApplyMode(prevMode);
      pushToast({
        tone: 'error',
        title: t('editor.aiModeUpdateFailedTitle'),
        description: err instanceof Error ? err.message : t('editor.aiTryAgain'),
      });
    } finally {
      setSavingMode(false);
    }
  };

  return { aiApplyMode, savingMode, handleToggleApplyMode };
}
