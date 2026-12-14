import * as React from 'react';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, CVDesignConfig } from '@/types';
import { CanvasFloatingBar } from './panels/canvas-floating-bar';
import { findVisiblePageNumber, MM_TO_PX } from './panels/canvas-helpers';
import { CanvasStatusBanners } from './panels/canvas-status-banners';
import type { ZoomSetting } from './types';

export interface CanvasWorkspaceProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  selectedSection?: string;
  onSelectSection: (sectionKey: string) => void;
  onDesignChange: (next: CVDesignConfig) => void;
  onFitOnePage?: () => void;
}

/**
 * Center drafting table workspace rendering the live interactive CV canvas and viewport controls.
 */
export const CanvasWorkspace = React.memo(function CanvasWorkspace({
  profile,
  design,
  selectedSection,
  onSelectSection,
  onDesignChange,
  onFitOnePage,
}: CanvasWorkspaceProps) {
  const { t } = useI18n();
  const deferredProfile = React.useDeferredValue(profile);
  const deferredDesign = React.useDeferredValue(design);
  const [zoom, setZoom] = React.useState<ZoomSetting>('fit');
  const [fitScale, setFitScale] = React.useState(0.75);
  const [showMarginGuides, setShowMarginGuides] = React.useState(false);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [estimatedPages, setEstimatedPages] = React.useState(1);
  const [spilloverDismissed, setSpilloverDismissed] = React.useState(false);
  const [sampleNoticeDismissed, setSampleNoticeDismissed] = React.useState(false);
  const isSamplePersona =
    profile.personalDetails.email.trim().toLowerCase() === 'elena.vance@example.studio';

  const viewportRef = React.useRef<HTMLDivElement>(null);
  const sheetContainerRef = React.useRef<HTMLDivElement>(null);
  const scrollRafRef = React.useRef<number>(0);

  const pageWidthPx = design.paperSize.widthMm * MM_TO_PX;
  const pageHeightPx = design.paperSize.heightMm * MM_TO_PX;

  React.useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateFit = () => {
      const available = Math.max(280, el.clientWidth - 48);
      const nextFit = Math.min(
        1.05,
        Math.max(0.35, Number((available / pageWidthPx).toFixed(2))),
      );
      setFitScale(nextFit);
    };

    updateFit();
    const ro = new ResizeObserver(updateFit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pageWidthPx]);

  const effectiveScale = zoom === 'fit' ? fitScale : zoom;

  const handlePageCountChange = React.useCallback((count: number) => {
    const safeCount = Math.max(1, count);
    setEstimatedPages(safeCount);
    setCurrentPage((prev) => Math.max(1, Math.min(prev, safeCount)));
  }, []);

  React.useEffect(() => {
    return () => {
      if (scrollRafRef.current) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const handleViewportScroll = React.useCallback(() => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      const vp = viewportRef.current;
      const container = sheetContainerRef.current;
      if (!vp || !container) return;
      const bestPage = findVisiblePageNumber(vp, container);
      if (bestPage !== null) {
        setCurrentPage((prev) => (prev === bestPage ? prev : bestPage));
      }
    });
  }, []);

  const jumpToPage = (pageNum: number) => {
    const clamped = Math.max(1, Math.min(estimatedPages, pageNum));
    setCurrentPage(clamped);
    const vp = viewportRef.current;
    if (!vp) return;
    const pageEl = sheetContainerRef.current?.querySelector(
      `[data-cv-page="${clamped}"]`,
    ) as HTMLElement | null;
    if (pageEl) {
      const vpRect = vp.getBoundingClientRect();
      const pageRect = pageEl.getBoundingClientRect();
      const targetTop = Math.max(
        0,
        vp.scrollTop + (pageRect.top - vpRect.top) - 16,
      );
      vp.scrollTo({ top: targetTop, behavior: 'smooth' });
      return;
    }
    const yOffset = (clamped - 1) * pageHeightPx * effectiveScale;
    vp.scrollTo({ top: yOffset, behavior: 'smooth' });
  };

  return (
    <section
      aria-label={t('editor.canvasAria')}
      className="relative flex flex-col h-full min-h-0 min-w-0"
    >
      <div
        ref={viewportRef}
        onScroll={handleViewportScroll}
        className="flex-1 overflow-auto bg-[var(--bg-desk)] p-4 sm:p-6 pb-20 flex justify-center items-start"
      >
        <div className="flex flex-col items-center gap-3 pb-8">
          <CanvasStatusBanners
            isSamplePersona={isSamplePersona}
            sampleNoticeDismissed={sampleNoticeDismissed}
            atsFriendlyMode={Boolean(design.atsFriendlyMode)}
            estimatedPages={estimatedPages}
            spilloverDismissed={spilloverDismissed}
            onDismissSample={() => setSampleNoticeDismissed(true)}
            onDismissSpillover={() => setSpilloverDismissed(true)}
            onFitOnePage={onFitOnePage}
          />
          <div ref={sheetContainerRef} data-cv-sheet="true">
            <CVDocumentRenderer
              profile={deferredProfile}
              design={deferredDesign}
              scale={effectiveScale}
              showMarginGuides={showMarginGuides}
              selectedSection={selectedSection}
              onSelectSection={onSelectSection}
              onPageCountChange={handlePageCountChange}
            />
          </div>
        </div>
      </div>

      <CanvasFloatingBar
        zoom={zoom}
        fitScale={fitScale}
        design={design}
        showMarginGuides={showMarginGuides}
        currentPage={currentPage}
        estimatedPages={estimatedPages}
        onZoomChange={setZoom}
        onDesignChange={onDesignChange}
        onToggleMarginGuides={() => setShowMarginGuides((prev) => !prev)}
        onJumpToPage={jumpToPage}
      />
    </section>
  );
});
