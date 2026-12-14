import * as React from 'react';
import type { SafeUser, UserSettings } from '@/types';
import { useI18n } from '@/lib/i18n';
import {
  AI_SETTINGS_UPDATED_EVENT,
  resolveActiveAiEngine,
} from './ai-brain-modal';

export function useAppShellAi(user: SafeUser | null) {
  const { locale } = useI18n();
  const [aiBrainOpen, setAiBrainOpen] = React.useState(false);
  const [aiSettings, setAiSettings] = React.useState<UserSettings | null>(null);

  const fetchAiSummary = React.useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/settings');
      if (!res.ok) return;
      const data = (await res.json().catch(() => ({}))) as {
        settings?: UserSettings;
      };
      if (data.settings) {
        setAiSettings(data.settings);
      }
    } catch {
      // Non-fatal: pill gracefully defaults to Local status
    }
  }, [user]);

  React.useEffect(() => {
    if (!user) {
      setAiSettings(null);
      return;
    }
    void fetchAiSummary();
  }, [user, fetchAiSummary]);

  React.useEffect(() => {
    if (!user) return;
    const handleSettingsUpdated = (event: Event) => {
      const custom = event as CustomEvent<UserSettings | undefined>;
      if (custom.detail && typeof custom.detail.userId === 'string') {
        setAiSettings(custom.detail);
      } else {
        void fetchAiSummary();
      }
    };
    window.addEventListener(AI_SETTINGS_UPDATED_EVENT, handleSettingsUpdated);
    return () => {
      window.removeEventListener(AI_SETTINGS_UPDATED_EVENT, handleSettingsUpdated);
    };
  }, [user, fetchAiSummary]);

  const activeAiEngine = React.useMemo(
    () => resolveActiveAiEngine(aiSettings, locale),
    [aiSettings, locale],
  );

  return {
    aiBrainOpen,
    setAiBrainOpen,
    setAiSettings,
    activeAiEngine,
  };
}
