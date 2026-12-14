import * as React from 'react';
import { Cpu, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Button, Input } from '@/components/ui';
import type { ReferenceImageItem } from './reference-image-analyzer';
import { ReferenceImageDropzone } from './reference-image-dropzone';

export interface AiStudioComposerProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  lastPromptPrompt?: string | null;
  referenceImages: ReferenceImageItem[];
  onReferenceImagesChange: (images: ReferenceImageItem[]) => void;
  hasDraft: boolean;
  generating: boolean;
  polishing?: boolean;
  savingMode: 'save' | 'use' | null;
  busy: boolean;
  isVariationActive?: boolean;
  onSelectExactClone?: () => void;
  onDeepPolish?: () => void;
  onSubmit: (e: React.FormEvent) => void;
  highlightClone?: boolean;
}

export function AiStudioComposer({
  prompt,
  onPromptChange,
  lastPromptPrompt = null,
  referenceImages,
  onReferenceImagesChange,
  hasDraft,
  generating,
  polishing = false,
  savingMode,
  busy,
  isVariationActive = false,
  onSelectExactClone,
  onDeepPolish,
  onSubmit,
  highlightClone = false,
}: AiStudioComposerProps) {
  const { t } = useI18n();
  const hasPromptChanged = hasDraft && prompt.trim() !== (lastPromptPrompt ?? '').trim();
  const submitLabel = !hasDraft
    ? t('templates.aiStudio.generateLivePreview')
    : hasPromptChanged
      ? t('templates.aiStudio.applyPromptStyle')
      : t('templates.aiStudio.regenerateStyle');

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5"
    >
      <Input
        label={t('templates.aiStudio.promptLabel')}
        placeholder={t('templates.aiStudio.promptPlaceholder')}
        hint={t('templates.aiStudio.promptHint')}
        value={prompt}
        onChange={(e) => onPromptChange(e.target.value)}
        disabled={busy}
      />

      <ReferenceImageDropzone
        images={referenceImages}
        onChange={onReferenceImagesChange}
        disabled={busy}
        highlightClone={highlightClone}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="submit"
          variant="primary"
          size="sm"
          className="flex-1 min-w-[140px]"
          loading={generating}
          disabled={polishing || savingMode !== null}
          leftIcon={<Cpu className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {submitLabel}
        </Button>
        {hasDraft && referenceImages.length > 0 && onDeepPolish && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={polishing}
            disabled={busy && !polishing}
            onClick={onDeepPolish}
            leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {polishing
              ? t('templates.aiStudio.polishingStatus')
              : t('templates.aiStudio.deepPolishButton')}
          </Button>
        )}
        {isVariationActive && onSelectExactClone && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={onSelectExactClone}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {referenceImages.length >= 2
              ? t('templates.aiStudio.backToFusionBlend')
              : t('templates.aiStudio.backToExactClone')}
          </Button>
        )}
      </div>
    </form>
  );
}
