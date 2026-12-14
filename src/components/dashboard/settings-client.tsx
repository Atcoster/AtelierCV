import * as React from 'react';
import { Globe, KeyRound } from 'lucide-react';
import type { PaperFormat, ThemePreference, UserSettings } from '@/types';
import { LOCALE_META, SUPPORTED_LOCALES, useI18n, type AppLocale } from '@/lib/i18n';
import {
  applyThemeToDom,
  readExplicitStoredTheme,
  readStoredThemePreference,
  THEME_UPDATED_EVENT,
  type ThemeUpdateDetail,
} from '@/lib/theme';
import {
  AI_SETTINGS_UPDATED_EVENT,
  dispatchAiSettingsUpdated,
  FALLBACK_AI_MODEL_PRESETS,
  type AIModelPresetMap,
} from '@/components/layout/ai-brain-modal';
import { AiProviderWorkspace } from '@/components/layout/ai-provider-workspace';
import { Badge, Card, CardDescription, CardHeader, CardTitle, ErrorBanner, Select, Skeleton, useToast } from '@/components/ui';
import { SettingsPrivacyAndDataSection } from './settings-data-card';

export function SettingsClient() {
  const { locale, setLocale, t } = useI18n();
  const { pushToast } = useToast();
  const [settings, setSettings] = React.useState<UserSettings | null>(null);
  const [presets, setPresets] = React.useState<AIModelPresetMap>(FALLBACK_AI_MODEL_PRESETS);
  const [theme, setTheme] = React.useState<ThemePreference>(() => readStoredThemePreference());
  const [paperSize, setPaperSize] = React.useState<PaperFormat>('A4');
  const [selectedLocale, setSelectedLocale] = React.useState<AppLocale>(locale);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const localeRef = React.useRef(locale);
  const tRef = React.useRef(t);
  localeRef.current = locale;
  tRef.current = t;

  const loadSettings = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/settings');
      const data = (await res.json().catch(() => ({}))) as { settings?: UserSettings; presets?: AIModelPresetMap; error?: string };
      if (!res.ok || !data.settings) throw new Error(data.error || tRef.current('settings.loadErrorFallback'));

      const loaded = data.settings;
      if (data.presets) setPresets(data.presets);
      setSettings(loaded);
      setSelectedLocale(loaded.locale ?? localeRef.current);
      setPaperSize(loaded.defaultPaperSize ?? 'A4');

      // Sync mismatch if header Sun/Moon button changed localStorage before DB was saved
      const explicitBrowserTheme = readExplicitStoredTheme();
      const dbTheme = loaded.theme ?? 'light';
      if (explicitBrowserTheme && explicitBrowserTheme !== dbTheme) {
        setTheme(explicitBrowserTheme);
        void fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ theme: explicitBrowserTheme }) });
      } else {
        setTheme(dbTheme);
        applyThemeToDom(dbTheme, { broadcast: true });
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : tRef.current('errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  React.useEffect(() => {
    const onThemeSync = (event: Event) => {
      const custom = event as CustomEvent<ThemeUpdateDetail>;
      if (custom.detail?.preference) setTheme(custom.detail.preference);
    };
    const onAiSync = (event: Event) => {
      const custom = event as CustomEvent<UserSettings | undefined>;
      if (custom.detail && typeof custom.detail.userId === 'string') setSettings(custom.detail);
    };
    window.addEventListener(THEME_UPDATED_EVENT, onThemeSync);
    window.addEventListener(AI_SETTINGS_UPDATED_EVENT, onAiSync);
    return () => {
      window.removeEventListener(THEME_UPDATED_EVENT, onThemeSync);
      window.removeEventListener(AI_SETTINGS_UPDATED_EVENT, onAiSync);
    };
  }, []);

  const patchPreference = React.useCallback(
    async (patch: Record<string, unknown>) => {
      try {
        const res = await fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
        const data = (await res.json().catch(() => ({}))) as { settings?: UserSettings; error?: string };
        if (!res.ok || !data.settings) throw new Error(data.error || t('settings.saveError'));
        setSettings(data.settings);
        dispatchAiSettingsUpdated(data.settings);
        pushToast({ title: t('settings.saveSuccess'), tone: 'success' });
      } catch (err) {
        pushToast({ title: t('settings.saveError'), description: err instanceof Error ? err.message : t('errors.saveFailed'), tone: 'error' });
      }
    },
    [pushToast, t],
  );

  const handleAiUpdated = React.useCallback((updated: UserSettings) => {
    setSettings(updated);
    dispatchAiSettingsUpdated(updated);
  }, []);

  if (loading) {
    return (
      <div className="w-full space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-36 w-full" rounded="lg" />
        <Skeleton className="h-56 w-full" rounded="lg" />
      </div>
    );
  }

  if (loadError) {
    return <div className="w-full"><ErrorBanner title={t('settings.loadErrorTitle')} message={loadError} onRetry={loadSettings} retryLabel={t('common.retry')} /></div>;
  }

  return (
    <div className="w-full space-y-4">
      <div className="border-b border-[var(--border-hairline)] pb-3">
        <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">{t('settings.title')}</h1>
        <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">{t('settings.subtitle')}</p>
      </div>

      <Card surface="tile" padding="md" className="space-y-3">
        <CardHeader className="mb-0 flex-wrap gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--accent-tint)] text-[var(--accent-fg)]">
              <Globe className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <CardTitle as="h2">{t('settings.appearanceTitle')}</CardTitle>
              <CardDescription>{t('settings.languageDesc')}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
          <Select label={t('common.languageLabel')} value={selectedLocale} onChange={(e) => { const next = e.target.value as AppLocale; setSelectedLocale(next); void setLocale(next); void patchPreference({ locale: next }); }} options={SUPPORTED_LOCALES.map((loc) => ({ value: loc, label: `${LOCALE_META[loc].code} · ${LOCALE_META[loc].nativeName}` }))} />
          <Select label={t('settings.paperLabel')} value={paperSize} onChange={(e) => { const next = e.target.value as PaperFormat; setPaperSize(next); void patchPreference({ defaultPaperSize: next }); }} options={[{ value: 'A4', label: t('templates.paperA4Full') }, { value: 'Letter', label: t('templates.paperLetterFull') }]} />
          <Select label={t('settings.themeLabel')} value={theme} onChange={(e) => { const next = e.target.value as ThemePreference; setTheme(next); applyThemeToDom(next); void patchPreference({ theme: next }); }} options={[{ value: 'light', label: t('common.themeLight') }, { value: 'dark', label: t('common.themeDark') }, { value: 'system', label: t('settings.themeSystem') }]} />
        </div>
      </Card>

      <Card surface="tile" padding="md" className="space-y-3">
        <CardHeader className="mb-0 flex-wrap gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle as="h2">{t('settings.aiTitle')}</CardTitle>
            <CardDescription>{t('settings.aiDesc')} {t('settings.aiLocalSqliteNote')}</CardDescription>
          </div>
          <Badge tone="accent" className="shrink-0"><KeyRound className="h-3 w-3" aria-hidden="true" />{t('settings.aesBadge')}</Badge>
        </CardHeader>
        <AiProviderWorkspace settings={settings} presets={presets} onSettingsUpdated={handleAiUpdated} />
      </Card>

      <SettingsPrivacyAndDataSection />
    </div>
  );
}
