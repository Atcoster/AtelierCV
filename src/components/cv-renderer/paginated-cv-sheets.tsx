import type * as React from 'react';
import type { AppLocale } from '@/lib/i18n/locales';
import { isDarkHexColor } from './core/color-utils';
import { PaginatedSheetPageCard } from './core/paginated-sheet-page';
import { usePaginatedSheetSlices } from './core/use-paginated-measurement';
import { computeFullPageMinHeightPx } from './sheet-backdrop-utils';

export interface PaginatedCVSheetsProps {
  sheetWidthPx: number;
  sheetHeightPx: number;
  scale: number;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  pageBackgroundColor: string;
  pageBackgroundImage?: string;
  continuationPageBackgroundImage?: string;
  showMarginGuides?: boolean;
  isPrint?: boolean;
  locale?: AppLocale;
  onPageCountChange?: (count: number) => void;
  measurementKey: string;
  renderSheet: (ctx: {
    isMeasurement: boolean;
    pageNumber: number;
    forcedMinHeightPx?: number;
    suppressSheetBackground?: boolean;
  }) => React.ReactNode;
}

export function PaginatedCVSheets({
  sheetWidthPx,
  sheetHeightPx,
  scale,
  marginTopPx,
  marginRightPx,
  marginBottomPx,
  marginLeftPx,
  pageBackgroundColor,
  pageBackgroundImage,
  continuationPageBackgroundImage,
  showMarginGuides = false,
  isPrint = false,
  locale = 'en',
  onPageCountChange,
  measurementKey,
  renderSheet,
}: PaginatedCVSheetsProps) {
  const { measureHostRef, slices } = usePaginatedSheetSlices({
    sheetWidthPx,
    sheetHeightPx,
    marginTopPx,
    marginBottomPx,
    measurementKey,
    onPageCountChange,
  });

  const safeTopPx = Math.max(20, Math.min(Math.round(marginTopPx), Math.round(sheetHeightPx * 0.2)));
  const scaledWidthPx = Math.ceil(sheetWidthPx * scale);
  const scaledHeightPx = Math.ceil(sheetHeightPx * scale);
  const pageGapPx = isPrint ? 0 : Math.max(16, Math.round(24 * Math.min(1, Math.max(0.7, scale))));
  const isDarkCanvas = isDarkHexColor(pageBackgroundColor);
  const paperBorderColor = isDarkCanvas ? 'rgba(255, 255, 255, 0.14)' : '#E5E1D8';
  const forcedMinHeightPx = computeFullPageMinHeightPx({
    slices,
    sheetHeightPx,
    safeTopPx,
    scale,
  });

  return (
    <div
      data-cv-paginated="true"
      data-cv-page-count={slices.length}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isPrint ? 'flex-start' : 'center',
        gap: `${pageGapPx}px`,
        position: 'relative',
      }}
    >
      {/* Hidden 1:1 unscaled measurement copy with zero layout footprint */}
      <div
        aria-hidden="true"
        inert
        style={{
          position: 'absolute',
          width: 0,
          height: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          visibility: 'hidden',
        }}
      >
        <div ref={measureHostRef} style={{ width: `${sheetWidthPx}px` }}>
          {renderSheet({ isMeasurement: true, pageNumber: 0 })}
        </div>
      </div>

      {slices.map((slice) => (
        <PaginatedSheetPageCard
          key={slice.pageNumber}
          slice={slice}
          totalPages={slices.length}
          sheetWidthPx={sheetWidthPx}
          scaledWidthPx={scaledWidthPx}
          scaledHeightPx={scaledHeightPx}
          scale={scale}
          safeTopPx={safeTopPx}
          marginTopPx={marginTopPx}
          marginRightPx={marginRightPx}
          marginBottomPx={marginBottomPx}
          marginLeftPx={marginLeftPx}
          pageBackgroundColor={pageBackgroundColor}
          pageBackgroundImage={pageBackgroundImage}
          continuationPageBackgroundImage={continuationPageBackgroundImage}
          paperBorderColor={paperBorderColor}
          showMarginGuides={showMarginGuides}
          isPrint={isPrint}
          locale={locale}
          forcedMinHeightPx={forcedMinHeightPx}
          renderSheet={renderSheet}
        />
      ))}
    </div>
  );
}
