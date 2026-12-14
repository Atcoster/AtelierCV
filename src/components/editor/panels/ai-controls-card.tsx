import { Eye, Sparkles, Zap } from 'lucide-react';
import { Badge, Button, Select, Textarea } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { AIApplyMode, CareerProfile } from '@/types';
import { AI_EDITOR_ACTIONS } from '../types';

export interface AiControlsCardProps {
  profile: CareerProfile;
  aiApplyMode: AIApplyMode;
  savingMode: boolean;
  selectedActionId: string;
  targetKey: string;
  customInput: string;
  loading: boolean;
  hasResponse: boolean;
  onToggleApplyMode: (next: AIApplyMode) => void;
  onActionChange: (id: string) => void;
  onTargetChange: (key: string) => void;
  onCustomInputChange: (val: string) => void;
  onRunAssist: () => void;
}

/**
 * Top AI assistant controls card for mode selection, action choice, target section, and execution.
 */
export function AiControlsCard({
  profile,
  aiApplyMode,
  savingMode,
  selectedActionId,
  targetKey,
  customInput,
  loading,
  hasResponse,
  onToggleApplyMode,
  onActionChange,
  onTargetChange,
  onCustomInputChange,
  onRunAssist,
}: AiControlsCardProps) {
  const { t } = useI18n();
  const getActionLabel = (actionId: string) => t(`editor.aiAct_${actionId}_label`);
  const getActionDesc = (actionId: string) => t(`editor.aiAct_${actionId}_desc`);

  const targetOptions = [
    { value: 'summary', label: t('profile.summary') },
    ...profile.workExperience.map((role) => ({
      value: role.id,
      label: `${role.role || t('editor.aiUntitledRole')} (${role.company || t('editor.fieldCompany')})`,
    })),
    { value: 'custom', label: t('editor.aiCustomPassageOption') },
  ];

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
          <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            {t('editor.aiTitle')}
          </h3>
        </div>
        <Badge tone="accent">{t('editor.aiActionsBadge')}</Badge>
      </div>

      <div
        role="radiogroup"
        aria-label={t('editor.aiApplyModeAria')}
        className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-1"
      >
        {(
          [
            { mode: 'autopilot', label: t('editor.aiAutoApply'), Icon: Zap },
            { mode: 'review', label: t('editor.aiPreviewMode'), Icon: Eye },
          ] as const
        ).map(({ mode, label, Icon }) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={aiApplyMode === mode}
            disabled={savingMode}
            onClick={() => onToggleApplyMode(mode)}
            className={cn(
              'flex min-h-[44px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-md px-2 text-[12px] font-semibold',
              'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:opacity-60',
              aiApplyMode === mode
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <p className="text-[12.5px] leading-snug text-[var(--ink-secondary)]">
        {aiApplyMode === 'autopilot'
          ? t('editor.aiAutoApplySubtitle')
          : t('editor.aiSubtitle')}
      </p>

      <Select
        label={t('editor.aiTargetSectionLabel')}
        value={targetKey}
        onChange={(e) => onTargetChange(e.target.value)}
        options={targetOptions}
      />

      <div className="space-y-1.5">
        <span className="text-[11.5px] font-medium text-[var(--ink-secondary)]">
          {t('editor.aiQuickPicksLabel')}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(targetKey === 'summary'
            ? (['improve_summary', 'make_shorter', 'find_relevant_skills', 'optimize_for_job'] as const)
            : (['make_impactful', 'improve_experience', 'make_shorter', 'optimize_for_job'] as const)
          ).map((quickId) => (
            <button
              key={quickId}
              type="button"
              onClick={() => onActionChange(quickId)}
              className={cn(
                'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors duration-150',
                selectedActionId === quickId
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
              )}
            >
              {getActionLabel(quickId)}
            </button>
          ))}
        </div>
      </div>

      <Select
        label={t('editor.aiActionLabel')}
        value={selectedActionId}
        onChange={(e) => onActionChange(e.target.value)}
        options={AI_EDITOR_ACTIONS.map((act) => ({
          value: act.id,
          label: getActionLabel(act.id),
        }))}
        hint={getActionDesc(selectedActionId)}
      />

      {targetKey === 'custom' && (
        <Textarea
          label={t('editor.aiCustomPassageLabel')}
          rows={3}
          placeholder={t('editor.aiCustomPassagePlaceholder')}
          value={customInput}
          onChange={(e) => onCustomInputChange(e.target.value)}
        />
      )}

      <Button
        variant="primary"
        className="w-full"
        loading={loading}
        onClick={onRunAssist}
        leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
      >
        {hasResponse ? t('editor.aiRegenerateDraftBtn') : getActionLabel(selectedActionId)}
      </Button>
    </div>
  );
}
