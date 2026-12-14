import * as React from 'react';
import { Check, ChevronRight, UserCheck } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { OnboardingStage } from '../types';
import type { AutoSaveStatus } from './onboarding-storage';

export interface OnboardingStepperHeaderProps {
  stage: OnboardingStage;
  autoSaveStatus: AutoSaveStatus;
  onSelectStage: (stage: OnboardingStage) => void;
}

export function OnboardingStepperHeader({
  stage,
  autoSaveStatus,
  onSelectStage,
}: OnboardingStepperHeaderProps) {
  const { t } = useI18n();
  const stages: Array<{ id: OnboardingStage; step: string; label: string }> = [
    { id: 'source', step: '01', label: t('create.stepSource') },
    { id: 'verify', step: '02', label: t('create.stepVerify') },
    { id: 'opportunity', step: '03', label: t('create.stepOpportunity') },
  ];
  const stageIdx = stages.findIndex((s) => s.id === stage);

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)]">
          {t('create.craftTitle')}
        </h1>
        {autoSaveStatus === 'saving' && <Badge tone="neutral">{t('common.saving')}</Badge>}
        {autoSaveStatus === 'saved' && <Badge tone="success">{t('common.autoSavedBadge')}</Badge>}
        {autoSaveStatus === 'error' && <Badge tone="danger">{t('profile.saveFailed')}</Badge>}
      </div>

      <nav aria-label={t('create.onboardingStepsAria')} className="flex flex-wrap items-center gap-1.5">
        {stages.map((item, idx) => {
          const isActive = item.id === stage;
          const isComplete = idx < stageIdx;
          const clickable = idx <= stageIdx;
          return (
            <React.Fragment key={item.id}>
              <button
                type="button"
                disabled={!clickable}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => {
                  if (clickable) onSelectStage(item.id);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 min-h-[44px] sm:min-h-[32px] text-[12.5px] font-medium transition-colors duration-150 ease-[var(--ease-atelier)]',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)] font-semibold'
                    : isComplete
                      ? 'border-[var(--border-strong)] bg-[var(--bg-tile)] text-[var(--ink-primary)] hover:bg-[var(--bg-tray)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] text-[var(--ink-muted)] cursor-not-allowed',
                )}
              >
                <span className="font-mono text-[11px] tabular-nums">
                  {isComplete ? (
                    <Check className="h-3.5 w-3.5 text-[var(--semantic-success)]" aria-hidden="true" />
                  ) : (
                    item.step
                  )}
                </span>
                <span>{item.label}</span>
              </button>
              {idx < stages.length - 1 && (
                <ChevronRight
                  className="hidden sm:block h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </nav>
    </div>
  );
}

export interface FastTrackMasterBannerProps {
  completionPct: number;
  onContinue: () => void;
}

export function FastTrackMasterBanner({
  completionPct,
  onContinue,
}: FastTrackMasterBannerProps) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-tint)] px-3.5 py-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <UserCheck className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
        <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className="text-[13px] font-semibold text-[var(--ink-primary)] tabular-nums">
            {t('create.fastTrackTitle', { pct: completionPct })}
          </p>
          <p className="hidden lg:inline text-[12.5px] text-[var(--ink-secondary)] truncate">
            {t('create.fastTrackDesc')}
          </p>
        </div>
      </div>
      <Button
        variant="primary"
        size="sm"
        className="w-full sm:w-auto shrink-0"
        onClick={onContinue}
      >
        {t('create.fastTrackBtn')}
      </Button>
    </div>
  );
}
