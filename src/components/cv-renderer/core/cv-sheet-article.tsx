import type * as React from 'react';
import type { CVDesignConfig, PremiumVariant } from '@/types';
import { cn } from '@/lib/cn';

export interface CVSheetRenderContext {
  isContinuationChild: boolean;
  isPaginatedChild: boolean;
  isMeasurement: boolean;
  pageNumber: number;
}

export interface CVSheetArticleProps {
  design: CVDesignConfig;
  baseSheetStyle: React.CSSProperties;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  scale?: number;
  showMarginGuides?: boolean;
  isPrint: boolean;
  premiumVariant?: PremiumVariant;
  className?: string;
  id?: string;
  isPaginatedChild?: boolean;
  isMeasurement?: boolean;
  pageNumber?: number;
  forcedMinHeightPx?: number;
  suppressSheetBackground?: boolean;
  renderChildren: (ctx: CVSheetRenderContext) => React.ReactNode;
}

export function CVSheetArticle({
  design,
  baseSheetStyle,
  marginTopPx,
  marginRightPx,
  marginBottomPx,
  marginLeftPx,
  scale = 1,
  showMarginGuides = false,
  isPrint,
  premiumVariant,
  className,
  id,
  isPaginatedChild = false,
  isMeasurement = false,
  pageNumber = 1,
  forcedMinHeightPx,
  suppressSheetBackground = false,
  renderChildren,
}: CVSheetArticleProps) {
  const isContinuationChild = Boolean(isPaginatedChild && !isMeasurement && pageNumber > 1);
  const shouldScaleInline = !isPrint && !isPaginatedChild && scale !== 1;
  const articleStyle: React.CSSProperties = {
    ...baseSheetStyle,
    minHeight: !isPrint && forcedMinHeightPx ? `${forcedMinHeightPx}px` : baseSheetStyle.minHeight,
    ...(suppressSheetBackground ? { backgroundColor: 'transparent', backgroundImage: undefined } : {}),
    ...(shouldScaleInline ? { transform: `scale(${scale})`, transformOrigin: 'top left' } : {}),
  };
  const resolvedId = isMeasurement ? undefined : !isPaginatedChild || pageNumber === 1 ? id : undefined;

  return (
    <article
      id={resolvedId}
      data-template-id={design.templateId}
      data-premium-variant={premiumVariant}
      data-ats-mode={design.atsFriendlyMode ? 'true' : 'false'}
      style={articleStyle}
      className={cn(
        'cv-document-sheet',
        isPrint && !isPaginatedChild
          ? 'print-sheet'
          : isPaginatedChild
            ? undefined
            : 'shadow-[0_10px_32px_-8px_rgba(24,22,19,0.16),0_2px_6px_rgba(24,22,19,0.06)] border border-[#E5E1D8]',
        className,
      )}
    >
      {showMarginGuides && !isPrint && !isPaginatedChild && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: `${marginTopPx}px`,
            right: `${marginRightPx}px`,
            bottom: `${marginBottomPx}px`,
            left: `${marginLeftPx}px`,
            border: '1px dashed rgba(27, 67, 50, 0.35)',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
      )}
      {renderChildren({ isContinuationChild, isPaginatedChild, isMeasurement, pageNumber })}
    </article>
  );
}
