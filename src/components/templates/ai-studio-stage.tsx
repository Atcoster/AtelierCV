import { Loader2, Sparkles } from 'lucide-react';
import type { CareerProfile } from '@/types';
import { getTemplateById } from '@/lib/templates';
import { useI18n } from '@/lib/i18n';
import { Badge, Skeleton } from '@/components/ui';
import { ScaledCVPreview } from './scaled-cv-preview';
import { AiStudioCloneProgress } from './ai-studio-clone-progress';
import { AiStudioDensityToggle } from './ai-studio-density-toggle';
import { AiStudioVersionStrip } from './ai-studio-version-strip';
import type { DensityLevel, GeneratedTemplateDraft } from './ai-studio-helpers';
import type { StudioDraftVersion } from './use-ai-studio-actions';

export interface AiStudioPreviewStageProps {
  draft: GeneratedTemplateDraft | null;
  templateName: string;
  generating: boolean;
  isImageClone: boolean;
  cloneStage: number;
  density: DensityLevel;
  onDensityChange: (density: DensityLevel) => void;
  busy: boolean;
  hasRealProfileContent: boolean;
  previewProfile: CareerProfile;
  versions: StudioDraftVersion[];
  activeVersionIdx: number;
  onSelectVersion: (idx: number) => void;
}

export function AiStudioPreviewStage({
  draft,
  templateName,
  generating,
  isImageClone,
  cloneStage,
  density,
  onDensityChange,
  busy,
  hasRealProfileContent,
  previewProfile,
  versions,
  activeVersionIdx,
  onSelectVersion,
}: AiStudioPreviewStageProps) {
  const { locale, t } = useI18n();
  const baseTemplate = draft ? getTemplateById(draft.baseTemplateId) : null;

  return (
    <div className="space-y-2.5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
            {t('templates.aiStudio.liveSpecimenHeading')}
          </p>
          {draft && (
            <p className="text-[12.5px] text-[var(--ink-secondary)] truncate">
              {templateName || draft.name}
              {baseTemplate
                ? ` · ${t('templates.aiStudio.basedOnTemplate', { name: baseTemplate.name })}`
                : ''}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {draft && (
            <AiStudioDensityToggle
              density={density}
              onDensityChange={onDensityChange}
              busy={busy}
            />
          )}
          <Badge tone="neutral">
            {hasRealProfileContent
              ? t('templates.aiStudio.yourProfileBadge')
              : t('templates.aiStudio.samplePersonaBadge')}
          </Badge>
        </div>
      </div>

      <div className="relative rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-desk)] p-3 sm:p-3.5">
        {generating ? (
          <div className="mx-auto max-w-[420px] space-y-3">
            {isImageClone ? (
              <AiStudioCloneProgress activeStage={cloneStage} />
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-[12.5px] font-medium text-[var(--ink-primary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-fg)]" aria-hidden="true" />
                {t('templates.aiStudio.composingStatus')}
              </div>
            )}
            <Skeleton className="w-full aspect-[210/297] rounded-lg" />
          </div>
        ) : draft ? (
          <div className="mx-auto max-w-[420px] space-y-3">
            <AiStudioVersionStrip
              versions={versions}
              activeVersionIdx={activeVersionIdx}
              onSelectVersion={onSelectVersion}
            />
            <ScaledCVPreview
              profile={previewProfile}
              design={{ ...draft.designConfig, documentLocale: locale }}
              className="border-[var(--border-hairline)] shadow-[0_6px_22px_rgba(24,22,19,0.14)]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-[12px] text-[var(--ink-secondary)]">
              <span className="truncate">
                {draft.designConfig.typography.headingFont} /{' '}
                {draft.designConfig.typography.bodyFont}
              </span>
              <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
                {typeof draft.fidelityScore === 'number' && (
                  <Badge
                    tone={draft.fidelityScore >= 88 ? 'success' : 'accent'}
                    className="tabular-nums"
                  >
                    {t('templates.aiStudio.fidelityMatchBadge', {
                      score: Math.round(draft.fidelityScore),
                    })}
                  </Badge>
                )}
                <span className="tabular-nums text-[var(--ink-muted)]">
                  {draft.designConfig.layout.columns === 2
                    ? t('templates.aiStudio.twoColumns')
                    : t('templates.aiStudio.oneColumn')}{' '}
                  ·{' '}
                  {draft.designConfig.atsFriendlyMode
                    ? t('templates.aiStudio.atsStrict')
                    : t('templates.aiStudio.editorialMode')}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-[420px] aspect-[210/297] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-6 flex flex-col items-center justify-center text-center gap-4">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-tint)] text-[var(--accent-fg)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-xs">
              <h3 className="font-display text-[19px] font-semibold text-[var(--ink-primary)]">
                {t('templates.aiStudio.emptyTitle')}
              </h3>
              <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                {t('templates.aiStudio.emptyDesc')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
