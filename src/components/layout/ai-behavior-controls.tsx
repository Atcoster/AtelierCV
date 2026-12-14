import { Eye, Zap } from 'lucide-react';
import type { AIApplyMode, UserSettings } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Switch } from '@/components/ui';

interface AiBehaviorControlsProps {
  settings: UserSettings | null;
  activeApplyMode: AIApplyMode;
  savingPreference: boolean;
  onPatchSettings: (
    patch: Record<string, unknown>,
    toast?: { title: string; description?: string },
  ) => Promise<UserSettings | null>;
}

export function AiBehaviorControls({
  settings,
  activeApplyMode,
  savingPreference,
  onPatchSettings,
}: AiBehaviorControlsProps) {
  const { t } = useI18n();

  const modes = [
    {
      id: 'autopilot' as const,
      icon: Zap,
      title: t('aiBrain.autopilotTitle'),
      desc: t('aiBrain.autopilotDesc'),
      toastTitle: t('aiBrain.autopilotEnabledTitle'),
      toastDesc: t('aiBrain.autopilotEnabledDesc'),
    },
    {
      id: 'review' as const,
      icon: Eye,
      title: t('aiBrain.reviewTitle'),
      desc: t('aiBrain.reviewDesc'),
      toastTitle: t('aiBrain.reviewEnabledTitle'),
      toastDesc: t('aiBrain.reviewEnabledDesc'),
    },
  ];

  return (
    <div className="space-y-2.5">
      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
        {t('aiBrain.applyModeHeading')}
      </p>
      <div
        role="radiogroup"
        aria-label={t('aiBrain.applyModeHeading')}
        className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
      >
        {modes.map((mode) => {
          const Icon = mode.icon;
          const checked = activeApplyMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              role="radio"
              aria-checked={checked}
              disabled={savingPreference}
              onClick={() =>
                !checked &&
                void onPatchSettings(
                  { aiApplyMode: mode.id },
                  { title: mode.toastTitle, description: mode.toastDesc },
                )
              }
              className={cn(
                'flex min-h-[64px] flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:opacity-60',
                checked
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)]/65'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] hover:border-[var(--border-strong)]',
              )}
            >
              <span className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--ink-primary)]">
                <Icon className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
                {mode.title}
              </span>
              <span className="text-[12px] leading-snug text-[var(--ink-secondary)]">
                {mode.desc}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-4 py-3">
        <Switch
          checked={settings?.aiAutoFallback ?? true}
          disabled={savingPreference}
          onCheckedChange={(checked) =>
            void onPatchSettings(
              { aiAutoFallback: checked },
              {
                title: checked
                  ? t('aiBrain.autoFallbackOnTitle')
                  : t('aiBrain.autoFallbackOffTitle'),
              },
            )
          }
          label={t('aiBrain.autoFallbackLabel')}
          description={t('aiBrain.autoFallbackDesc')}
        />
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-4 py-3">
        <Switch
          checked={settings?.privacyRedactPii ?? true}
          disabled={savingPreference}
          onCheckedChange={(checked) =>
            void onPatchSettings(
              { privacyRedactPii: checked },
              {
                title: checked
                  ? t('aiBrain.redactPiiOnTitle')
                  : t('aiBrain.redactPiiOffTitle'),
                description: checked
                  ? t('aiBrain.redactPiiOnDesc')
                  : t('aiBrain.redactPiiOffDesc'),
              },
            )
          }
          label={t('aiBrain.redactPiiLabel')}
          description={t('aiBrain.redactPiiDesc')}
        />
      </div>
    </div>
  );
}
