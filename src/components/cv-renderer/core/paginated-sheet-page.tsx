import type * as React from 'react';
import { getLocalizedPageOfLabel } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import type { PageSlice } from '../pagination-utils';

export interface PaginatedSheetPageProps {
  slice: PageSlice;
  totalPages: number;
  sheetWidthPx: number;
  scaledWidthPx: number;
  scaledHeightPx: number;
  scale: number;
  safeTopPx: number;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  pageBackgroundColor: string;
  pageBackgroundImage?: string;
  continuationPageBackgroundImage?: string;
  paperBorderColor: string;
  showMarginGuides: boolean;
  isPrint?: boolean;
  locale: AppLocale;
  forcedMinHeightPx: number;
  renderSheet: (ctx: {
    isMeasurement: boolean;
    pageNumber: number;
    forcedMinHeightPx?: number;
    suppressSheetBackground?: boolean;
  }) => React.ReactNode;
}

export function PaginatedSheetPageCard({
  slice,
  totalPages,
  sheetWidthPx,
  scaledWidthPx,
  scaledHeightPx,
  scale,
  safeTopPx,
  marginTopPx,
  marginRightPx,
  marginBottomPx,
  marginLeftPx,
  pageBackgroundColor,
  pageBackgroundImage,
  continuationPageBackgroundImage,
  paperBorderColor,
  showMarginGuides,
  isPrint = false,
  locale,
  forcedMinHeightPx,
  renderSheet,
}: PaginatedSheetPageProps) {
  const isFirst = slice.pageNumber === 1;
  const isLast = slice.pageNumber === totalPages;
  const viewportTopScaled = isFirst ? 0 : Math.round(safeTopPx * scale);
  const availableViewportHeight = Math.max(0, scaledHeightPx - viewportTopScaled);
  const sliceContentScaled = Math.ceil((slice.endY - slice.startY) * scale);
  const viewportHeightScaled = isLast
    ? availableViewportHeight
    : Math.min(availableViewportHeight, sliceContentScaled);
  const cardBgImage = isFirst
    ? pageBackgroundImage
    : (continuationPageBackgroundImage ?? pageBackgroundImage);
  const suppressSheetBackground = isFirst ? Boolean(pageBackgroundImage) : true;

  return (
    <div
      data-cv-page={slice.pageNumber}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: isPrint ? '0px' : '6px',
        ...(isPrint
          ? {
              breakAfter: isLast ? 'auto' : 'page',
              pageBreakAfter: isLast ? 'auto' : 'always',
            }
          : {}),
      }}
    >
      <div
        className={isPrint ? 'print-sheet' : undefined}
        style={{
          position: 'relative',
          width: `${scaledWidthPx}px`,
          height: `${scaledHeightPx}px`,
          boxSizing: 'content-box',
          overflow: 'hidden',
          backgroundColor: pageBackgroundColor,
          backgroundImage: cardBgImage,
          backgroundSize: '100% 100%',
          boxShadow: isPrint
            ? 'none'
            : `0 0 0 1px ${paperBorderColor}, 0 10px 30px -8px rgba(24,22,19,0.22), 0 2px 6px rgba(24,22,19,0.08)`,
          borderRadius: isPrint ? '0px' : '2px',
          flexShrink: 0,
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
      >
        {!isLast && !cardBgImage && Boolean(continuationPageBackgroundImage) && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: `${Math.max(0, viewportTopScaled + viewportHeightScaled - 1)}px`,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundImage: continuationPageBackgroundImage,
              backgroundSize: '100% 100%',
              pointerEvents: 'none',
              zIndex: 0,
            }}
          />
        )}
        <div
          style={{
            position: 'absolute',
            top: `${viewportTopScaled}px`,
            left: 0,
            width: `${scaledWidthPx}px`,
            height: `${viewportHeightScaled}px`,
            overflow: 'hidden',
            zIndex: 1,
          }}
        >
          <div
            style={{
              width: `${sheetWidthPx}px`,
              transform: `scale(${scale}) translateY(-${slice.startY}px)`,
              transformOrigin: 'top left',
            }}
          >
            {renderSheet({
              isMeasurement: false,
              pageNumber: slice.pageNumber,
              forcedMinHeightPx,
              suppressSheetBackground,
            })}
          </div>
        </div>

        {showMarginGuides && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: `${marginTopPx * scale}px`,
              right: `${marginRightPx * scale}px`,
              bottom: `${marginBottomPx * scale}px`,
              left: `${marginLeftPx * scale}px`,
              border: '1px dashed rgba(27, 67, 50, 0.35)',
              pointerEvents: 'none',
              zIndex: 10,
            }}
          />
        )}
      </div>

      {!isPrint && totalPages > 1 && (
        <div
          aria-hidden="true"
          style={{
            fontSize: '11px',
            fontWeight: 500,
            fontVariantNumeric: 'tabular-nums',
            color: 'var(--ink-muted, #6B655D)',
            letterSpacing: '0.02em',
          }}
        >
          {getLocalizedPageOfLabel(slice.pageNumber, totalPages, locale)}
        </div>
      )}
    </div>
  );
}
