import { LayoutTemplate, ScanSearch, X } from 'lucide-react';
import {
  isBannerSplitCloneHints,
} from '@/lib/ai/template-clone-layout';
import {
  isBaxterRailCloneHints,
  isInterlockingArchCloneHints,
  isUniversalCloneHints,
} from '@/lib/ai/template-visual-matcher';
import { useI18n } from '@/lib/i18n/context';
import {
  mergeReferenceVisualHints,
  type ReferenceImageItem,
} from './reference-image-analyzer';

interface ReferenceImageThumbsProps {
  images: ReferenceImageItem[];
  disabled: boolean;
  onRemove: (id: string) => void;
}

export function ReferenceImageThumbs({
  images,
  disabled,
  onRemove,
}: ReferenceImageThumbsProps) {
  const { t } = useI18n();
  if (images.length === 0) return null;

  const mergedHints = mergeReferenceVisualHints(images);
  const isUniversalDetected = isUniversalCloneHints(mergedHints);
  const isArchDetected = isInterlockingArchCloneHints(mergedHints);
  const isBannerSplitDetected = !isUniversalDetected && isBannerSplitCloneHints(mergedHints);
  const isBaxterDetected = isBaxterRailCloneHints(mergedHints);
  const keepPhotoShape = isArchDetected || mergedHints?.photoFrame === 'arch-bottom';
  const keepFrameShape =
    isBannerSplitDetected ||
    isBaxterDetected ||
    mergedHints?.hasPhoto ||
    Boolean(mergedHints?.universalClone?.photoSlot);

  return (
    <div className="mb-1.5 flex items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-1.5">
      <div className="flex items-center gap-1.5 shrink-0">
        {images.map((item) => (
          <div
            key={item.id}
            className="relative h-16 w-12 overflow-hidden rounded border border-[var(--border-hairline)] bg-[var(--bg-tray)]"
          >
            <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover object-top" />
            <button
              type="button"
              data-touch-compact
              onClick={() => onRemove(item.id)}
              disabled={disabled}
              aria-label={t('templates.aiStudio.refImageRemove', { name: item.name })}
              className="absolute right-0.5 top-0.5 flex h-6 w-6 sm:h-5 sm:w-5 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] opacity-95 hover:opacity-100"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
          <ScanSearch className="h-3 w-3 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
          <span className="truncate">{t('templates.aiStudioFreeScannerBadge')}</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {images.length >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-tint)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-fg)]">
              <LayoutTemplate className="h-2.5 w-2.5" aria-hidden="true" />
              {t('templates.aiStudioCloneMultiFusionDetected', { count: images.length })}
            </span>
          )}
          {images.length < 2 && isUniversalDetected && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-tint)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-fg)]">
              <LayoutTemplate className="h-2.5 w-2.5" aria-hidden="true" />
              {t('templates.aiStudioCloneUniversalDetected')}
            </span>
          )}
          {images.length < 2 && isArchDetected && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-tint)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-fg)]">
              <LayoutTemplate className="h-2.5 w-2.5" aria-hidden="true" />
              {t('templates.aiStudioCloneArchDetected')}
            </span>
          )}
          {images.length < 2 && isBannerSplitDetected && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-tint)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-fg)]">
              <LayoutTemplate className="h-2.5 w-2.5" aria-hidden="true" />
              {t('templates.aiStudioCloneBannerSplitDetected')}
            </span>
          )}
          {images.length < 2 && isBaxterDetected && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-tint)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-fg)]">
              <LayoutTemplate className="h-2.5 w-2.5" aria-hidden="true" />
              {t('templates.aiStudioCloneBaxterDetected')}
            </span>
          )}
          {keepPhotoShape ? (
            <span className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-1.5 py-0.5 text-[11px] text-[var(--ink-muted)]">
              {t('templates.aiStudioCloneKeepPhotoShape')}
            </span>
          ) : keepFrameShape ? (
            <span className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-1.5 py-0.5 text-[11px] text-[var(--ink-muted)]">
              {t('templates.aiStudioCloneKeepFrameShape')}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
