import { Wand2 } from 'lucide-react';
import type { CoverLetterTone } from '@/types';
import { ErrorBanner, Input, Select, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { VIBE_CHIPS, type PreviewDraft, type VibeChip } from './types';

export interface TemplateStudioFormPaneProps {
  error: string | null;
  prompt: string;
  targetRole: string;
  toneOverride: CoverLetterTone | '';
  aiPreview: PreviewDraft | null;
  onPromptChange: (value: string) => void;
  onTargetRoleChange: (value: string) => void;
  onToneOverrideChange: (value: CoverLetterTone | '') => void;
  onSelectVibeChip: (chip: VibeChip) => void;
}

/**
 * Left-hand form column for CoverLetterTemplateModal.
 */
export function TemplateStudioFormPane({
  error,
  prompt,
  targetRole,
  toneOverride,
  aiPreview,
  onPromptChange,
  onTargetRoleChange,
  onToneOverrideChange,
  onSelectVibeChip,
}: TemplateStudioFormPaneProps) {
  const { t } = useI18n();

  return (
    <div className="lg:col-span-7 space-y-4">
      {error && <ErrorBanner message={error} />}

      <div className="space-y-2">
        <span className="block text-[12px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
          {t('coverLetters.vibePresetsLabel')}
        </span>
        <div className="flex flex-wrap gap-2">
          {VIBE_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => onSelectVibeChip(chip)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] transition-colors"
            >
              <Wand2 className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
              {t(chip.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <Textarea
        label={t('coverLetters.promptLabel')}
        rows={4}
        placeholder={t('coverLetters.promptPlaceholder')}
        value={prompt}
        onChange={(e) => onPromptChange(e.target.value)}
        required
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label={t('coverLetters.targetRoleOptionalLabel')}
          placeholder={t('coverLetters.targetRolePlaceholder')}
          value={targetRole}
          onChange={(e) => onTargetRoleChange(e.target.value)}
        />
        <Select
          label={t('coverLetters.voiceToneOptionalLabel')}
          value={toneOverride}
          onChange={(e) => onToneOverrideChange(e.target.value as CoverLetterTone | '')}
          options={[
            { value: '', label: t('coverLetters.toneAutoDetect') },
            { value: 'editorial', label: t('coverLetters.toneOptionEditorial') },
            { value: 'executive', label: t('coverLetters.toneOptionExecutiveShort') },
            { value: 'technical', label: t('coverLetters.toneOptionTechnical') },
            { value: 'warm-collaborative', label: t('coverLetters.toneOptionWarm') },
            { value: 'concise', label: t('coverLetters.toneOptionConcise') },
          ]}
        />
      </div>

      {aiPreview && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5 space-y-1.5 text-[12px] text-[var(--ink-secondary)]">
          <p>
            <strong className="text-[var(--ink-primary)]">
              {t('coverLetters.openingGuideLabel')}
            </strong>{' '}
            {aiPreview.openingGuidance}
          </p>
          <p>
            <strong className="text-[var(--ink-primary)]">
              {t('coverLetters.bodyGuideLabel')}
            </strong>{' '}
            {aiPreview.bodyGuidance}
          </p>
          <p>
            <strong className="text-[var(--ink-primary)]">
              {t('coverLetters.closingGuideLabel')}
            </strong>{' '}
            {aiPreview.closingGuidance}
          </p>
        </div>
      )}
    </div>
  );
}
