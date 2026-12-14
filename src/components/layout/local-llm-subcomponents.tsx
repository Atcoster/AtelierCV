import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { LocalLlmPreset } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { LOCAL_LLM_PRESETS, type StatusBanner } from './local-llm-api';

interface LocalLlmPresetSelectorProps {
  preset: LocalLlmPreset;
  baseUrl: string;
  onSelectPreset: (nextPreset: LocalLlmPreset, nextUrl: string) => void;
}

export function LocalLlmPresetSelector({
  preset,
  baseUrl,
  onSelectPreset,
}: LocalLlmPresetSelectorProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-1.5">
      <p className="text-[12px] font-medium text-[var(--ink-secondary)]">
        {t('aiBrain.localPresetLabel')}
      </p>
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        role="group"
        aria-label={t('aiBrain.localPresetLabel')}
      >
        {LOCAL_LLM_PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={preset === item.id}
            onClick={() => {
              const nextUrl =
                item.id !== 'custom' ||
                !baseUrl.trim() ||
                LOCAL_LLM_PRESETS.slice(0, 3).some((p) => p.url === baseUrl.trim())
                  ? item.url
                  : baseUrl;
              onSelectPreset(item.id, nextUrl);
            }}
            className={cn(
              'min-h-[44px] sm:min-h-[36px] rounded-lg border px-2.5 text-[12.5px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
              preset === item.id
                ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)] font-semibold'
                : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
            )}
          >
            {t(item.labelKey)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LocalLlmStatusBanner({ status }: { status: StatusBanner }) {
  return (
    <div
      role={status.ok ? 'status' : 'alert'}
      className={cn(
        'flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-[12.5px]',
        status.ok
          ? 'border-[var(--semantic-success)]/30 bg-[var(--semantic-success-bg)] text-[var(--ink-primary)]'
          : 'border-[var(--semantic-danger)]/35 bg-[var(--semantic-danger-bg)] text-[var(--ink-primary)]',
      )}
    >
      <div className="flex items-start gap-2 min-w-0">
        {status.ok ? (
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[var(--semantic-success)] mt-0.5"
            aria-hidden="true"
          />
        ) : (
          <AlertCircle
            className="h-4 w-4 shrink-0 text-[var(--semantic-danger)] mt-0.5"
            aria-hidden="true"
          />
        )}
        <span className="min-w-0 break-words leading-snug">{status.message}</span>
      </div>
      {typeof status.latencyMs === 'number' && status.latencyMs > 0 && (
        <span className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums">
          {status.latencyMs} ms
        </span>
      )}
    </div>
  );
}
