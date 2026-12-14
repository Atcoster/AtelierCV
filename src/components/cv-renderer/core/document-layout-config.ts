import type * as React from 'react';
import type { CareerProfile, CVColorConfig, CVCustomSection, CVDesignConfig } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { buildSidebarGradient } from '../premium-parts';
import { buildDarkSidebarColors } from './color-utils';
import { mmToPx } from './format-and-photo';
import { partitionSectionsForLayout } from './layout-partition';
import { sectionHasContent } from './section-meta';

export interface DocumentLayoutConfig {
  sheetWidthPx: number;
  sheetHeightPx: number;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  innerGutterPx: number;
  renderTwoColumn: boolean;
  sidebarIsLeft: boolean;
  sidebarInTopHeader: boolean;
  mainKeys: string[];
  sidebarKeys: string[];
  customMain: CVCustomSection[];
  customSidebar: CVCustomSection[];
  mainPercent: number;
  sidebarPercent: number;
  isFullBleedSidebar: boolean;
  isFullBleedHeader: boolean;
  isDarkSidebar: boolean;
  usesEdgeToEdgeCanvas: boolean;
  sidebarColorOverride?: CVColorConfig;
  continuousSidebarGradient?: string;
  twoColGridBg?: string;
  baseSheetStyle: React.CSSProperties;
  sidebarPadding: string;
  mainPadding?: string;
}

export function computeDocumentLayoutConfig({
  profile,
  design,
  variant,
  isPrint,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  isPrint: boolean;
}): DocumentLayoutConfig {
  const { paperSize, layout, typography, colors } = design;
  const widthMm = paperSize.widthMm || 210;
  const heightMm = paperSize.heightMm || 297;
  const sheetWidthPx = mmToPx(widthMm);
  const sheetHeightPx = mmToPx(heightMm);
  const bodyFamily = resolveCvFontFamily(typography.bodyFont);

  const isTwoColumn =
    !design.atsFriendlyMode &&
    layout.columns === 2 &&
    layout.sidebarPosition !== 'none' &&
    layout.columnWidth.sidebarPercent > 0;

  const { mainKeys, sidebarKeys, customMain, customSidebar } = partitionSectionsForLayout(
    design,
    isTwoColumn,
  );

  const sidebarHasContent =
    sidebarKeys.some((k) => sectionHasContent(profile, k)) || customSidebar.length > 0;
  const renderTwoColumn = isTwoColumn && sidebarHasContent;
  const sidebarIsLeft = layout.sidebarPosition === 'left';
  const sidebarInTopHeader = renderTwoColumn && layout.headerPosition === 'sidebar-top';

  const marginTopPx = Math.max(24, mmToPx(layout.marginsMm.top) + layout.paddingPx);
  const marginRightPx = Math.max(24, mmToPx(layout.marginsMm.right) + layout.paddingPx);
  const marginBottomPx = Math.max(24, mmToPx(layout.marginsMm.bottom) + layout.paddingPx);
  const marginLeftPx = Math.max(24, mmToPx(layout.marginsMm.left) + layout.paddingPx);
  const innerGutterPx = 22;

  const mainPercent = renderTwoColumn ? layout.columnWidth.mainPercent : 100;
  const sidebarPercent = renderTwoColumn ? layout.columnWidth.sidebarPercent : 0;

  const isFullBleedSidebar =
    renderTwoColumn &&
    (variant.sidebarStyle === 'full-bleed-dark' || variant.sidebarStyle === 'full-bleed-tinted');
  const isFullBleedHeader =
    !sidebarInTopHeader &&
    (variant.headerStyle === 'full-bleed-banner' ||
      variant.headerStyle === 'two-tone-banner' ||
      variant.headerStyle === 'ribbon-accent' ||
      (variant.headerStyle === 'full-width-band' && isFullBleedSidebar));
  const isDarkSidebar = renderTwoColumn && variant.sidebarStyle === 'full-bleed-dark';
  const sidebarColorOverride = isDarkSidebar ? buildDarkSidebarColors(colors) : undefined;
  const usesEdgeToEdgeCanvas = isFullBleedHeader || isFullBleedSidebar;

  const sidebarBgHex = isDarkSidebar ? colors.primary : colors.surface;
  const side = sidebarIsLeft ? 'left' : 'right';
  const continuousSidebarGradient =
    isFullBleedSidebar && sidebarInTopHeader
      ? buildSidebarGradient(side, sidebarPercent, sidebarBgHex, colors.background)
      : undefined;
  const twoColGridBg =
    isFullBleedSidebar && !sidebarInTopHeader
      ? buildSidebarGradient(side, sidebarPercent, sidebarBgHex, colors.background)
      : undefined;

  const baseSheetStyle: React.CSSProperties = {
    width: isPrint ? `${widthMm}mm` : `${sheetWidthPx}px`,
    minHeight: isPrint ? `${heightMm}mm` : `${sheetHeightPx}px`,
    backgroundColor: colors.background,
    backgroundImage: continuousSidebarGradient,
    color: colors.body,
    fontFamily: bodyFamily,
    fontSize: `${typography.fontSizePt}pt`,
    fontWeight: typography.fontWeight.body,
    lineHeight: typography.lineHeight,
    letterSpacing: `${typography.letterSpacingEm}em`,
    textAlign: typography.alignment,
    paddingTop: usesEdgeToEdgeCanvas ? '0px' : `${marginTopPx}px`,
    paddingRight: usesEdgeToEdgeCanvas ? '0px' : `${marginRightPx}px`,
    paddingBottom: usesEdgeToEdgeCanvas ? '0px' : `${marginBottomPx}px`,
    paddingLeft: usesEdgeToEdgeCanvas ? '0px' : `${marginLeftPx}px`,
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    boxSizing: 'border-box',
    overflowX: 'hidden',
    overflowY: 'visible',
    userSelect: 'text',
  };

  const sidebarPadding = isFullBleedSidebar
    ? `${sidebarInTopHeader ? marginTopPx : Math.max(16, layout.sectionSpacingPx)}px ${
        sidebarIsLeft ? innerGutterPx : marginRightPx
      }px ${marginBottomPx}px ${sidebarIsLeft ? marginLeftPx : innerGutterPx}px`
    : variant.sidebarTinted
      ? '14px'
      : sidebarIsLeft
        ? `0 ${Math.round(innerGutterPx * 0.72)}px 0 0`
        : `0 0 0 ${Math.round(innerGutterPx * 0.72)}px`;

  const mainPadding = isFullBleedSidebar
    ? `${sidebarInTopHeader ? marginTopPx : Math.max(16, layout.sectionSpacingPx)}px ${
        sidebarIsLeft ? marginRightPx : innerGutterPx
      }px ${marginBottomPx}px ${sidebarIsLeft ? innerGutterPx : marginLeftPx}px`
    : isFullBleedHeader && !renderTwoColumn
      ? `${Math.max(16, layout.sectionSpacingPx)}px ${marginRightPx}px ${marginBottomPx}px ${marginLeftPx}px`
      : undefined;

  return {
    sheetWidthPx,
    sheetHeightPx,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    innerGutterPx,
    renderTwoColumn,
    sidebarIsLeft,
    sidebarInTopHeader,
    mainKeys,
    sidebarKeys,
    customMain,
    customSidebar,
    mainPercent,
    sidebarPercent,
    isFullBleedSidebar,
    isFullBleedHeader,
    isDarkSidebar,
    usesEdgeToEdgeCanvas,
    sidebarColorOverride,
    continuousSidebarGradient,
    twoColGridBg,
    baseSheetStyle,
    sidebarPadding,
    mainPadding,
  };
}
