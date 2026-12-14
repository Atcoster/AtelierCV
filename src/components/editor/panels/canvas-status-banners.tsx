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
        <div className="no-print inline-flex items-center gap-2 rounded-full border border-[var(--semantic-warning)]/40 bg-[var(--bg-elevated)] px-3 py-1 shadow-[var(--shadow-tile)]">
          <TriangleAlert className="h-3.5 w-3.5 text-[var(--semantic-warning)] shrink-0" aria-hidden="true" />
          <span className="text-[12px] font-medium text-[var(--ink-primary)]">
            {t('editor.sampleDataNotice')}
          </span>
          <Link
            to="/profile"
            className="text-[12px] font-semibold text-[var(--accent-fg)] hover:underline"
          >
            {t('editor.fillFromProfileCta')}
          </Link>
          <button
            type="button"
            aria-label={t('editor.dismiss')}
            onClick={onDismissSample}
            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {atsFriendlyMode && <Badge tone="accent">{t('editor.atsActiveBanner')}</Badge>}

      {estimatedPages > 1 && !spilloverDismissed && onFitOnePage && (
        <div className="no-print inline-flex items-center gap-2 rounded-full border border-[var(--semantic-warning)]/40 bg-[var(--bg-elevated)] px-3 py-1 shadow-[var(--shadow-tile)]">
          <span className="text-[12px] font-medium text-[var(--ink-primary)] tabular-nums">
            {t('editor.pageSpilloverNotice', { count: estimatedPages })}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={onFitOnePage}
            leftIcon={<Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />}
            className="h-7 px-2.5 text-[11.5px]"
          >
            {t('editor.fitOnePage')}
          </Button>
          <button
            type="button"
            aria-label={t('editor.dismiss')}
            onClick={onDismissSpillover}
            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
