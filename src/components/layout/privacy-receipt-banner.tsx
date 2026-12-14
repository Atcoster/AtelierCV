import { Lock, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { UserSettings } from '@/types';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui';
import type { ActiveAiEngineSummary } from './ai-engine-utils';

export type PrivacyReceiptMode =
  | 'offline-rules'
  | 'local-llm'
  | 'cloud-redacted'
  | 'cloud-unredacted';

export function resolvePrivacyReceiptMode(
  settings: UserSettings | null,
  activeEngine: Pick<ActiveAiEngineSummary, 'provider' | 'isExternal'>,
): PrivacyReceiptMode {
  if (activeEngine.provider === 'local') return 'local-llm';
  if (!activeEngine.isExternal || activeEngine.provider === 'deterministic') {
    return 'offline-rules';
  }
  return settings?.privacyRedactPii !== false
    ? 'cloud-redacted'
    : 'cloud-unredacted';
}

export interface PrivacyReceiptBannerProps {
  settings: UserSettings | null;
  activeEngine: ActiveAiEngineSummary;
}

/**
 * Verifiable runtime posture strip telling the user truthfully how AI data & keys are handled.
 */
export function PrivacyReceiptBanner({
  settings,
  activeEngine,
}: PrivacyReceiptBannerProps) {
  const { t } = useI18n();
  const mode = resolvePrivacyReceiptMode(settings, activeEngine);
  const isStrictPrivate = mode === 'offline-rules' || mode === 'local-llm';

  const receiptKey =
    mode === 'offline-rules'
      ? 'aiBrain.privacyReceiptOffline'
      : mode === 'local-llm'
        ? 'aiBrain.privacyReceiptLocalLlm'
        : mode === 'cloud-redacted'
          ? 'aiBrain.privacyReceiptCloudRedacted'
          : 'aiBrain.privacyReceiptCloudUnredacted';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3.5 py-2.5">
      <div className="flex items-start gap-2.5 min-w-0">
        {mode === 'cloud-unredacted' ? (
          <TriangleAlert className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" />
        ) : (
          <ShieldCheck
            className={cn(
              'h-4 w-4 shrink-0 mt-0.5',
              isStrictPrivate ? 'text-[var(--semantic-success)]' : 'text-[var(--accent-fg)]',
            )}
            aria-hidden="true"
          />
        )}
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
            {activeEngine.activeModel
              ? t('aiBrain.activeWithModel', { provider: activeEngine.fullLabel, model: activeEngine.activeModel })
              : t('aiBrain.activeLabel', { provider: activeEngine.fullLabel })}
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)]">
            {t(receiptKey)}
          </p>
        </div>
      </div>
      <Badge tone="accent">
        <Lock className="h-3 w-3" aria-hidden="true" />
        {t('aiBrain.encryptionBadge')}
      </Badge>
    </div>
  );
}
