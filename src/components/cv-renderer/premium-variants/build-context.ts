import type * as React from 'react';
import type { CareerProfile, CVDesignConfig } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import type { AppLocale } from '@/lib/i18n';
import { getLocalizedCvDocumentLabels, getLocalizedSectionTitle } from '@/lib/i18n/cv-labels';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { partitionPremiumSections, splitDisplayName } from '../premium-parts';
import {
  buildDarkSidebarColors,
  collectContacts,
  mmToPx,
  resolveVisibility,
} from '../renderer-utils';
import { buildComposableCloneBackdrops } from '../composable-backdrop';
import { buildPremiumSheetBackdrops } from '../sheet-backdrop-utils';
import { buildUniversalBackdropImages } from '../universal-clone/backdrop-svg';
import { getSidebarSectionSet, type PremiumVariantContext } from './types';

export interface BuildPremiumSheetInput {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  isPrint: boolean;
  asPreview: boolean;
  activeUiLocale: AppLocale;
  onSelectSection?: (sectionKey: string) => void;
  selectedSection: string | null;
}

export function buildPremiumSheetSetup(input: BuildPremiumSheetInput) {
  const {
    profile,
    design,
    variant,
    isPrint,
    asPreview,
    activeUiLocale,
    onSelectSection,
    selectedSection,
  } = input;
  const { paperSize, layout, typography, colors, photoSettings } = design;
  const docLocale: AppLocale = design.documentLocale ?? (isPrint ? 'en' : activeUiLocale);
  const docLabels = getLocalizedCvDocumentLabels(docLocale);
  const contactTitle = getLocalizedSectionTitle('contact', docLocale);
  const premiumVariant = layout.premiumVariant;
  const visibility = resolveVisibility(design);
  const headingFamily = resolveCvFontFamily(typography.headingFont);
  const bodyFamily = resolveCvFontFamily(typography.bodyFont);
  const contacts = collectContacts(profile, visibility);
  const fullName = profile.personalDetails.fullName.trim() || docLabels.yourName;
  const { firstPart, lastPart } = splitDisplayName(fullName, docLocale);
  const headline = visibility.showHeadline ? profile.headline.trim() : '';
  const showPhoto =
    photoSettings.enabled && photoSettings.frame !== 'none' && !design.atsFriendlyMode;
  const isInteractive = !isPrint && Boolean(onSelectSection);

  const widthMm = paperSize.widthMm || 210;
  const heightMm = paperSize.heightMm || 297;
  const sheetWidthPx = mmToPx(widthMm);
  const sheetHeightPx = mmToPx(heightMm);
  const marginTopPx = Math.max(24, mmToPx(layout.marginsMm.top) + layout.paddingPx);
  const marginRightPx = Math.max(24, mmToPx(layout.marginsMm.right) + layout.paddingPx);
  const marginBottomPx = Math.max(24, mmToPx(layout.marginsMm.bottom) + layout.paddingPx);
  const marginLeftPx = Math.max(24, mmToPx(layout.marginsMm.left) + layout.paddingPx);

  const sidebarPercent = layout.columnWidth.sidebarPercent || 35;
  const mainPercent = 100 - sidebarPercent;
  const NameTag: 'div' | 'h1' = asPreview ? 'div' : 'h1';

  const { mainKeys, sidebarKeys, customMain, customSidebar } = partitionPremiumSections(
    design,
    profile,
    getSidebarSectionSet(premiumVariant),
  );
  const darkRailColors = buildDarkSidebarColors(colors);

  const sheetBg = colors.background;
  const { pageBackgroundImage: sheetBgImage, continuationPageBackgroundImage } =
    premiumVariant === 'universal-clone'
      ? buildUniversalBackdropImages({
          spec: design.universalClone,
          colors,
          showDecorations: visibility.showDecorations,
        })
      : premiumVariant === 'composable-clone'
      ? buildComposableCloneBackdrops({
          cloneLayout: design.cloneLayout,
          sidebarPercent,
          mainPercent,
          colors,
        })
      : buildPremiumSheetBackdrops({
          premiumVariant,
          sidebarPercent,
          mainPercent,
          sheetWidthPx,
          marginLeftPx,
          marginRightPx,
          colors,
          showDecorations: visibility.showDecorations,
        });

  const baseSheetStyle: React.CSSProperties = {
    width: isPrint ? `${widthMm}mm` : `${sheetWidthPx}px`,
    minHeight: isPrint ? `${heightMm}mm` : `${sheetHeightPx}px`,
    backgroundColor: sheetBg,
    backgroundImage: sheetBgImage,
    ...(premiumVariant === 'universal-clone'
      ? {
          backgroundSize: `100% ${isPrint ? `${heightMm}mm` : `${sheetHeightPx}px`}`,
          backgroundRepeat: 'no-repeat',
        }
      : {}),
    color: colors.body,
    fontFamily: bodyFamily,
    fontSize: `${typography.fontSizePt}pt`,
    fontWeight: typography.fontWeight.body,
    lineHeight: typography.lineHeight,
    letterSpacing: `${typography.letterSpacingEm}em`,
    textAlign: typography.alignment,
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    boxSizing: 'border-box',
    overflowX: 'hidden',
    overflowY: 'visible',
    userSelect: 'text',
  };

  const baseCtx: Omit<PremiumVariantContext, 'isContinuationPage'> = {
    profile,
    design,
    variant,
    isPrint,
    isInteractive,
    selectedSection,
    onSelectSection,
    docLocale,
    docLabels,
    contactTitle,
    visibility,
    headingFamily,
    bodyFamily,
    contacts,
    fullName,
    firstPart,
    lastPart,
    headline,
    showPhoto,
    NameTag,
    sidebarPercent,
    mainPercent,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    mainKeys,
    sidebarKeys,
    customMain,
    customSidebar,
    darkRailColors,
  };

  return {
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
  };
}
