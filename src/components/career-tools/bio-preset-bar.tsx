import * as React from 'react';
import { ClipboardCopy, Sparkles, Undo2 } from 'lucide-react';
import { Button, Card, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { StatPill } from './tool-metrics-primitives';
import type { BioMetric, ToolsStudioContext } from './types';

export interface BioEntryItem {
  key: string;
  label: string;
  text: string;
  metric?: BioMetric;
}

export const BIO_PRESETS = [
  { id: 'recruiter', labelKey: 'tools.bioPresetRecruiter', value: 'Recruiter & hiring manager intro' },
  { id: 'speaker', labelKey: 'tools.bioPresetSpeaker', value: 'Conference & panel speaker bio' },
  { id: 'portfolio', labelKey: 'tools.bioPresetPortfolio', value: 'Personal portfolio About page' },
  { id: 'executive', labelKey: 'tools.bioPresetExecutive', value: 'Executive & leadership overview' },
] as const;

export function BioPresetBar({
  activeContext,
  disabled,
  onSelectPreset,
}: {
  activeContext: string;
  disabled?: boolean;
  onSelectPreset: (presetText: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {BIO_PRESETS.map((preset) => {
        const selected = activeContext.trim().toLowerCase() === preset.value.toLowerCase();
        return (
          <Button
            key={preset.id}
            type="button"
            variant={selected ? 'primary' : 'outline'}
            size="sm"
            disabled={disabled}
            onClick={() => onSelectPreset(preset.value)}
            className="h-7 px-2.5 text-xs"
          >
            {t(preset.labelKey)}
          </Button>
        );
      })}
    </div>
  );
}

export function BioUseSummaryButton({
  bioKey,
  bioText,
  context,
  undoSummary,
  onApplied,
  onUndone,
}: {
  bioKey: string;
  bioText: string;
  context: ToolsStudioContext;
  undoSummary: { bioKey: string; previousSummary: string } | null;
  onApplied: (slot: { bioKey: string; previousSummary: string }) => void;
  onUndone: () => void;
}) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [saving, setSaving] = React.useState(false);

  if (!context.profile || !bioText.trim()) return null;
  const isAppliedThis = undoSummary?.bioKey === bioKey;

  const handleApply = async () => {
    setSaving(true);
    try {
      const patched = await context.applyProfilePatch({ summary: bioText });
      if (patched) {
        onApplied({ bioKey, previousSummary: patched.previous.summary });
        pushToast({ title: t('tools.linkedinComboApplied'), tone: 'success' });
      }
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : t('tools.bioFailed'), tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = async () => {
    if (!undoSummary) return;
    setSaving(true);
    try {
      await context.applyProfilePatch({ summary: undoSummary.previousSummary });
      onUndone();
      pushToast({ title: t('tools.qualityUndoneToast'), tone: 'info' });
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : t('tools.bioFailed'), tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (isAppliedThis) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        loading={saving}
        onClick={() => void handleUndo()}
        leftIcon={<Undo2 className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        {t('tools.qualityUndoFix')}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      loading={saving}
      onClick={() => void handleApply()}
      leftIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
    >
      {t('tools.bioApplySummary')}
    </Button>
  );
}

export function BioResultList({
  entries,
  context,
  undoSummary,
  setUndoSummary,
}: {
  entries: BioEntryItem[];
  context: ToolsStudioContext;
  undoSummary: { bioKey: string; previousSummary: string } | null;
  setUndoSummary: (slot: { bioKey: string; previousSummary: string } | null) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      {entries.map((bio) => (
        <Card key={bio.key} surface="tile" padding="sm" className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)]">{bio.label}</h3>
              {bio.metric && (
                <StatPill label={t('tools.wordsCount', { count: bio.metric.words })} value={t('tools.readSeconds', { sec: bio.metric.readSeconds })} className="px-2 py-0.5" />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(bio.key === 'short' || bio.key === 'shortBio' || bio.key === 'elevator' || bio.key === 'elevatorPitch') && (
                <BioUseSummaryButton bioKey={bio.key} bioText={bio.text} context={context} undoSummary={undoSummary} onApplied={setUndoSummary} onUndone={() => setUndoSummary(null)} />
              )}
              <Button variant="outline" size="sm" onClick={() => void context.copyText(bio.text, t('tools.copiedLabel', { label: bio.label }))} leftIcon={<ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />}>
                {t('tools.copyButton')}
              </Button>
            </div>
          </div>
          <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[var(--ink-secondary)] select-text">{bio.text}</p>
        </Card>
      ))}
    </div>
  );
}
