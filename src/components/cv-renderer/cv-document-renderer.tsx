import * as React from 'react';
import type { CareerProfile, CVDesignConfig } from '@/types';
import { useI18n, type AppLocale } from '@/lib/i18n';
import { CVDocumentBody } from './core/document-columns';
import { computeDocumentLayoutConfig } from './core/document-layout-config';
import { resolveEffectiveVariant } from './core/layout-partition';
import { CustomHtmlRenderer } from './custom-html-renderer';
import { CVSheetShell } from './cv-sheet-shell';
import { PremiumCVRenderer } from './premium-cv-renderer';

export interface CVDocumentRendererProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  onSelectSection?: (sectionKey: string) => void;
  selectedSection?: string | null;
  scale?: number;
  showMarginGuides?: boolean;
  isPrint?: boolean;
  asPreview?: boolean;
  clipToSinglePage?: boolean;
  onPageCountChange?: (pageCount: number) => void;
  className?: string;
  id?: string;
}

export function CVDocumentRenderer({
  profile,
  design,
  onSelectSection,
  selectedSection = null,
  scale = 1,
  showMarginGuides = false,
  isPrint = false,
  asPreview = false,
  clipToSinglePage = false,
  onPageCountChange,
  className,
  id,
}: CVDocumentRendererProps) {
  const { locale: activeUiLocale } = useI18n();
  const docLocale: AppLocale = design.documentLocale ?? (isPrint ? 'en' : activeUiLocale);
  const effectiveDesign = React.useMemo<CVDesignConfig>(
    () => (design.documentLocale === docLocale ? design : { ...design, documentLocale: docLocale }),
    [design, docLocale],
  );
  const variant = resolveEffectiveVariant(effectiveDesign);
  const customHtmlTemplate = effectiveDesign.customHtmlTemplate;
  const isCustomHtmlActive = Boolean(customHtmlTemplate && !effectiveDesign.atsFriendlyMode);
  const premiumVariant = effectiveDesign.layout.premiumVariant;

  const isPremiumActive =
    !isCustomHtmlActive &&
    !effectiveDesign.atsFriendlyMode &&
    Boolean(premiumVariant && premiumVariant !== 'none');

  if (isPremiumActive) {
    return (
      <PremiumCVRenderer
        profile={profile}
        design={effectiveDesign}
        variant={variant}
        isPrint={isPrint}
        asPreview={asPreview}
        clipToSinglePage={clipToSinglePage}
        onPageCountChange={onPageCountChange}
        onSelectSection={onSelectSection}
        selectedSection={selectedSection}
        scale={scale}
        showMarginGuides={showMarginGuides}
        className={className}
        id={id}
      />
    );
  }

  const config = computeDocumentLayoutConfig({
    profile,
    design: effectiveDesign,
    variant,
    isPrint,
  });

  return (
    <CVSheetShell
      profile={profile}
      design={effectiveDesign}
      sheetWidthPx={config.sheetWidthPx}
      sheetHeightPx={config.sheetHeightPx}
      marginTopPx={config.marginTopPx}
      marginRightPx={config.marginRightPx}
      marginBottomPx={config.marginBottomPx}
      marginLeftPx={config.marginLeftPx}
      baseSheetStyle={config.baseSheetStyle}
      pageBackgroundColor={effectiveDesign.colors.background}
      pageBackgroundImage={config.continuousSidebarGradient}
      continuationPageBackgroundImage={config.continuousSidebarGradient ?? config.twoColGridBg}
      scale={scale}
      showMarginGuides={showMarginGuides}
      isPrint={isPrint}
      clipToSinglePage={clipToSinglePage}
      locale={docLocale}
      onPageCountChange={onPageCountChange}
      className={className}
      id={id}
      renderChildren={({ isContinuationChild }) =>
        isCustomHtmlActive && customHtmlTemplate ? (
          <CustomHtmlRenderer
            profile={profile}
            design={effectiveDesign}
            template={customHtmlTemplate}
            onSelectSection={onSelectSection}
          />
        ) : (
          <CVDocumentBody
            isContinuationChild={isContinuationChild}
            profile={profile}
            design={effectiveDesign}
            variant={variant}
            config={config}
            isPrint={isPrint}
            asPreview={asPreview}
            onSelectSection={onSelectSection}
            selectedSection={selectedSection}
          />
        )
      }
    />
  );
}
