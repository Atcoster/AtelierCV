import type { CareerProfile, CVDesignConfig } from '@/types';
import { useI18n } from '@/lib/i18n';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { CVSheetShell, type CVSheetRenderContext } from './cv-sheet-shell';
import { buildPremiumSheetSetup } from './premium-variants/build-context';
import { PREMIUM_VARIANT_REGISTRY } from './premium-variants/registry';

export interface PremiumCVRendererProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  isPrint: boolean;
  asPreview?: boolean;
  clipToSinglePage?: boolean;
  onPageCountChange?: (pageCount: number) => void;
  onSelectSection?: (sectionKey: string) => void;
  selectedSection?: string | null;
  scale?: number;
  showMarginGuides?: boolean;
  className?: string;
  id?: string;
}

export function PremiumCVRenderer({
  profile,
  design,
  variant,
  isPrint,
  asPreview = false,
  clipToSinglePage = false,
  onPageCountChange,
  onSelectSection,
  selectedSection = null,
  scale = 1,
  showMarginGuides = false,
  className,
  id,
}: PremiumCVRendererProps) {
  const { locale: activeUiLocale } = useI18n();
  const {
    premiumVariant,
    docLocale,
    sheetWidthPx,
    sheetHeightPx,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    sheetBg,
    sheetBgImage,
    continuationPageBackgroundImage,
    baseSheetStyle,
    baseCtx,
  } = buildPremiumSheetSetup({
    profile,
    design,
    variant,
    isPrint,
    asPreview,
    activeUiLocale,
    onSelectSection,
    selectedSection,
  });

  const VariantComponent =
    premiumVariant !== 'none' ? PREMIUM_VARIANT_REGISTRY[premiumVariant] : undefined;

  return (
    <CVSheetShell
      profile={profile}
      design={design}
      sheetWidthPx={sheetWidthPx}
      sheetHeightPx={sheetHeightPx}
      marginTopPx={marginTopPx}
      marginRightPx={marginRightPx}
      marginBottomPx={marginBottomPx}
      marginLeftPx={marginLeftPx}
      baseSheetStyle={baseSheetStyle}
      pageBackgroundColor={sheetBg}
      pageBackgroundImage={sheetBgImage}
      continuationPageBackgroundImage={continuationPageBackgroundImage}
      scale={scale}
      showMarginGuides={showMarginGuides}
      isPrint={isPrint}
      clipToSinglePage={clipToSinglePage}
      locale={docLocale}
      onPageCountChange={onPageCountChange}
      premiumVariant={premiumVariant}
      className={className}
      id={id}
      renderChildren={({ isContinuationChild }: CVSheetRenderContext) =>
        VariantComponent ? (
          <VariantComponent ctx={{ ...baseCtx, isContinuationPage: isContinuationChild }} />
        ) : null
      }
    />
  );
}
