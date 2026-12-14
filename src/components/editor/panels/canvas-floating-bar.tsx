import * as React from 'react';
import { ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { CVDesignConfig } from '@/types';
import type { ZoomSetting } from '../types';
import { CanvasViewPopover } from './canvas-view-popover';
import { CanvasZoomStepper } from './canvas-zoom-stepper';

export interface CanvasFloatingBarProps {
  zoom: ZoomSetting;
  fitScale: number;
  design: CVDesignConfig;
  showMarginGuides: boolean;
  currentPage: number;
  estimatedPages: number;
  onZoomChange: (next: ZoomSetting) => void;
  onDesignChange: (next: CVDesignConfig) => void;
  onToggleMarginGuides: () => void;
  onJumpToPage: (pageNum: number) => void;
}

/**
 * Floating bottom canvas pill with zoom stepper, page stepper, and View options popover.
 */
export function CanvasFloatingBar({
  zoom,
  fitScale,
  design,
  showMarginGuides,
  currentPage,
  estimatedPages,
  onZoomChange,
  onDesignChange,
  onToggleMarginGuides,
  onJumpToPage,
}: CanvasFloatingBarProps) {
  const { t } = useI18n();
  const [viewOpen, setViewOpen] = React.useState(false);
  const wrapRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!viewOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !wrapRef.current?.contains(e.target)) {
        setViewOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setViewOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [viewOpen]);

  const hasActiveViewFlags =
    showMarginGuides || design.atsFriendlyMode || design.showSourceBadges;

  return (
    <div
      ref={wrapRef}
      className="no-print absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-1.5rem)]"
    >
      {viewOpen && (
        <CanvasViewPopover
          design={design}
          showMarginGuides={showMarginGuides}
          onDesignChange={onDesignChange}
          onToggleMarginGuides={onToggleMarginGuides}
        />
      )}

      <div className="flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 backdrop-blur-md px-2 py-1 shadow-[var(--shadow-elevated)] overflow-x-auto max-w-full">
        <div className="shrink-0">
          <CanvasZoomStepper zoom={zoom} fitScale={fitScale} onZoomChange={onZoomChange} />
        </div>

        <span className="h-4 w-px bg-[var(--border-hairline)] shrink-0" aria-hidden="true" />

        <div className="inline-flex shrink-0 items-center gap-0.5 tabular-nums text-[12px]">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('editor.previousPageAria')}
            disabled={currentPage <= 1}
            onClick={() => onJumpToPage(currentPage - 1)}
            className="h-11 w-11 min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] sm:h-7 sm:w-7 rounded-full"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <span className="px-1 text-[var(--ink-secondary)] whitespace-nowrap">
            {currentPage} / {estimatedPages}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('editor.nextPageAria')}
            disabled={currentPage >= estimatedPages}
            onClick={() => onJumpToPage(currentPage + 1)}
            className="h-11 w-11 min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] sm:h-7 sm:w-7 rounded-full"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>

        <span className="h-4 w-px bg-[var(--border-hairline)] shrink-0" aria-hidden="true" />

        <button
          type="button"
          aria-label={t('editor.viewOptions')}
          aria-expanded={viewOpen}
          aria-haspopup="dialog"
          onClick={() => setViewOpen((prev) => !prev)}
          className={cn(
            'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-[28px] h-11 sm:h-7 text-[12px] font-medium transition-colors duration-150',
            viewOpen || hasActiveViewFlags
              ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-tray)]',
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden min-[480px]:inline">{t('editor.viewOptions')}</span>
          {hasActiveViewFlags && (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
            />
          )}
        </button>
      </div>
    </div>
  );
}
