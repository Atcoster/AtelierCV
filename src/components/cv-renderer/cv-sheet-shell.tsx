import * as React from 'react';
import type { CareerProfile, CVDesignConfig, PremiumVariant } from '@/types';
import type { AppLocale } from '@/lib/i18n';
import { ensureCvFontsLoaded } from '@/lib/fonts';
import { CVSheetArticle, type CVSheetRenderContext } from './core/cv-sheet-article';
import { PaginatedCVSheets } from './paginated-cv-sheets';

export type { CVSheetRenderContext };

export interface CVSheetShellProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  sheetWidthPx: number;
  sheetHeightPx: number;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  baseSheetStyle: React.CSSProperties;
  pageBackgroundColor: string;
  pageBackgroundImage?: string;
  continuationPageBackgroundImage?: string;
  scale?: number;
  showMarginGuides?: boolean;
  isPrint: boolean;
  clipToSinglePage?: boolean;
  locale: AppLocale;
  onPageCountChange?: (pageCount: number) => void;
  premiumVariant?: PremiumVariant;
  className?: string;
  id?: string;
  renderChildren: (ctx: CVSheetRenderContext) => React.ReactNode;
}

export function useCvMeasurementKey(profile: CareerProfile, design: CVDesignConfig): string {
  const prevRef = React.useRef<{ profile: CareerProfile; design: CVDesignConfig } | null>(null);
  const revRef = React.useRef(0);
  if (
    !prevRef.current ||
    prevRef.current.profile !== profile ||
    prevRef.current.design !== design
  ) {
    revRef.current += 1;
    prevRef.current = { profile, design };
  }
  return String(revRef.current);
}

export function CVSheetShell(props: CVSheetShellProps) {
  const {
    profile,
    design,
    sheetWidthPx,
    sheetHeightPx,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    pageBackgroundColor,
    pageBackgroundImage,
    continuationPageBackgroundImage,
    scale = 1,
    showMarginGuides = false,
    isPrint,
    clipToSinglePage = false,
    locale,
    onPageCountChange,
  } = props;
  const measurementKey = useCvMeasurementKey(profile, design);
  const headingFont = design.typography.headingFont;
  const bodyFont = design.typography.bodyFont;

  React.useEffect(() => {
    void ensureCvFontsLoaded([headingFont, bodyFont]);
  }, [headingFont, bodyFont]);

  if (clipToSinglePage) {
    const thumbnailArticle = <CVSheetArticle {...props} />;
    if (scale === 1) return thumbnailArticle;
    return (
      <div
        style={{
          width: `${Math.ceil(sheetWidthPx * scale)}px`,
          height: `${Math.round(sheetHeightPx * scale)}px`,
          overflow: 'hidden',
          position: 'relative',
          flexShrink: 0,
        }}
      >
        {thumbnailArticle}
      </div>
    );
  }

  return (
    <PaginatedCVSheets
      sheetWidthPx={sheetWidthPx}
      sheetHeightPx={sheetHeightPx}
      scale={isPrint ? 1 : scale}
      marginTopPx={marginTopPx}
      marginRightPx={marginRightPx}
      marginBottomPx={marginBottomPx}
      marginLeftPx={marginLeftPx}
      pageBackgroundColor={pageBackgroundColor}
      pageBackgroundImage={pageBackgroundImage}
      continuationPageBackgroundImage={continuationPageBackgroundImage}
      showMarginGuides={isPrint ? false : showMarginGuides}
      isPrint={isPrint}
      locale={locale}
      onPageCountChange={onPageCountChange}
      measurementKey={measurementKey}
      renderSheet={({ isMeasurement, pageNumber, forcedMinHeightPx, suppressSheetBackground }) => (
        <CVSheetArticle
          {...props}
          isPaginatedChild
          isMeasurement={isMeasurement}
          pageNumber={pageNumber}
          forcedMinHeightPx={forcedMinHeightPx}
          suppressSheetBackground={suppressSheetBackground}
        />
      )}
    />
  );
}
