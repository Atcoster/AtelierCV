import * as React from 'react';
import { computeSafePageBreaks, type PageSlice } from '../pagination-utils';
import { collectMeasuredBlocks, slicesEqual } from './measure-cv-blocks';

export function usePaginatedSheetSlices({
  sheetWidthPx,
  sheetHeightPx,
  marginTopPx,
  marginBottomPx,
  measurementKey,
  onPageCountChange,
}: {
  sheetWidthPx: number;
  sheetHeightPx: number;
  marginTopPx: number;
  marginBottomPx: number;
  measurementKey: string;
  onPageCountChange?: (count: number) => void;
}) {
  const measureHostRef = React.useRef<HTMLDivElement>(null);
  const [slices, setSlices] = React.useState<PageSlice[]>(() => [
    { pageNumber: 1, startY: 0, endY: Math.ceil(sheetHeightPx) },
  ]);

  const runMeasurement = React.useCallback(() => {
    const host = measureHostRef.current;
    if (!host) return;
    const sheetEl = (host.querySelector('.cv-document-sheet') as HTMLElement | null) ?? host;
    const totalHeightPx = Math.max(sheetHeightPx, Math.ceil(sheetEl.scrollHeight));
    const blocks = collectMeasuredBlocks(sheetEl);
    const nextSlices = computeSafePageBreaks({
      totalHeightPx,
      sheetHeightPx,
      topMarginPx: marginTopPx,
      bottomMarginPx: marginBottomPx,
      blocks,
    });

    setSlices((prev) => (slicesEqual(prev, nextSlices) ? prev : nextSlices));
  }, [sheetHeightPx, marginTopPx, marginBottomPx]);

  const prevWidthRef = React.useRef(sheetWidthPx);

  React.useLayoutEffect(() => {
    const widthChanged = prevWidthRef.current !== sheetWidthPx;
    prevWidthRef.current = sheetWidthPx;
    if (widthChanged || typeof window === 'undefined') {
      runMeasurement();
      return;
    }
    const rafId = window.requestAnimationFrame(runMeasurement);
    return () => window.cancelAnimationFrame(rafId);
  }, [runMeasurement, measurementKey, sheetWidthPx]);

  React.useEffect(() => {
    const host = measureHostRef.current;
    if (!host) return;
    const sheetEl = (host.querySelector('.cv-document-sheet') as HTMLElement | null) ?? host;

    let rafId = 0;
    const scheduleMeasure = () => {
      if (typeof window === 'undefined') return;
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(runMeasurement);
    };

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleMeasure) : null;
    observer?.observe(sheetEl);

    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) runMeasurement();
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      if (typeof window !== 'undefined') {
        window.cancelAnimationFrame(rafId);
      }
      observer?.disconnect();
    };
  }, [runMeasurement]);

  React.useEffect(() => {
    onPageCountChange?.(slices.length);
  }, [slices.length, onPageCountChange]);

  return { measureHostRef, slices };
}
