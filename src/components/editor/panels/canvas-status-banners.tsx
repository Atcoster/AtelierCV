import { Link } from 'react-router';
import { Minimize2, TriangleAlert, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export interface CanvasStatusBannersProps {
  isSamplePersona: boolean;
  sampleNoticeDismissed: boolean;
  atsFriendlyMode: boolean;
  estimatedPages: number;
  spilloverDismissed: boolean;
  onDismissSample: () => void;
  onDismissSpillover: () => void;
  onFitOnePage?: () => void;
}

/**
 * Compact warning & density status pills centered above the CV drafting sheet.
 */
export function CanvasStatusBanners({
  isSamplePersona,
  sampleNoticeDismissed,
  atsFriendlyMode,
  estimatedPages,
  spilloverDismissed,
  onDismissSample,
  onDismissSpillover,
  onFitOnePage,
}: CanvasStatusBannersProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {isSamplePersona && !sampleNoticeDismissed && (
        <div className="no-print inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl sm:rounded-full border border-[var(--semantic-warning)]/40 bg-[var(--bg-elevated)] px-3 py-1 shadow-[var(--shadow-tile)]">
          <TriangleAlert className="h-3.5 w-3.5 text-[var(--semantic-warning)] shrink-0" aria-hidden="true" />
          <span className="text-[12px] font-medium text-[var(--ink-primary)]">
            {t('editor.sampleDataNotice')}
          </span>
          <Link
            to="/profile"
            className="inline-flex items-center min-h-[40px] sm:min-h-0 text-[12px] font-semibold text-[var(--accent-fg)] hover:underline whitespace-nowrap"
          >
            {t('editor.fillFromProfileCta')}
          </Link>
          <button
            type="button"
            data-touch-compact=""
            aria-label={t('editor.dismiss')}
            onClick={onDismissSample}
            className="inline-flex h-10 w-10 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {atsFriendlyMode && <Badge tone="accent">{t('editor.atsActiveBanner')}</Badge>}

      {estimatedPages > 1 && !spilloverDismissed && onFitOnePage && (
        <div className="no-print inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl sm:rounded-full border border-[var(--semantic-warning)]/40 bg-[var(--bg-elevated)] px-3 py-1 shadow-[var(--shadow-tile)]">
          <span className="text-[12px] font-medium text-[var(--ink-primary)] tabular-nums">
            {t('editor.pageSpilloverNotice', { count: estimatedPages })}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={onFitOnePage}
            leftIcon={<Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />}
            className="px-2.5 text-[11.5px]"
          >
            {t('editor.fitOnePage')}
          </Button>
          <button
            type="button"
            data-touch-compact=""
            aria-label={t('editor.dismiss')}
            onClick={onDismissSpillover}
            className="inline-flex h-10 w-10 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
