import type * as React from 'react';
import type { CareerProfile, CVColorConfig, CVDesignConfig } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { resolveReadableAccentText } from '../sheet-backdrop-utils';
import { isDarkHexColor } from './color-utils';
import { getInitials, getPhotoFrameDimensions, getPhotoImageStyle, resolvePhotoSource } from './format-and-photo';

export interface HeaderStyleMeta {
  isCentered: boolean;
  isSplit: boolean;
  isSplitContactBar: boolean;
  isFullBand: boolean;
  useInverseText: boolean;
  isMonogram: boolean;
  wrapperStyle: React.CSSProperties;
  headerTextColor: string;
  headlineColor: string;
  contactColor: string;
  hairlineSepColor: string;
}

export function computeHeaderStyleMeta({
  design,
  variant,
  colors,
  isSidebarHeader,
  showPhoto,
  showDecorations,
  isInteractive,
  isSelected,
  fullBleedPadding,
}: {
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebarHeader: boolean;
  showPhoto: boolean;
  showDecorations: boolean;
  isInteractive: boolean;
  isSelected: boolean;
  fullBleedPadding?: { top: number; right: number; left: number };
}): HeaderStyleMeta {
  const { typography, layout } = design;
  const isCentered =
    !isSidebarHeader &&
    (layout.headerPosition === 'centered-editorial' || typography.alignment === 'center');
  const isSplit =
    !isSidebarHeader && !design.atsFriendlyMode && layout.headerPosition === 'top-split';
  const isFullBleedBanner = !isSidebarHeader && variant.headerStyle === 'full-bleed-banner';
  const isTwoToneBanner = !isSidebarHeader && variant.headerStyle === 'two-tone-banner';
  const isRibbonAccent = !isSidebarHeader && variant.headerStyle === 'ribbon-accent';
  const isSplitContactBar = !isSidebarHeader && variant.headerStyle === 'split-contact-bar';
  const isFullBand =
    !isSidebarHeader && (variant.headerStyle === 'full-width-band' || isFullBleedBanner);
  const isDarkHero = isFullBand && isDarkHexColor(colors.primary);
  const isInverseSidebar = isSidebarHeader && isDarkHexColor(colors.background);
  const useInverseText = isDarkHero || isInverseSidebar;
  const isBoxed = variant.headerStyle === 'boxed-border';
  const isLeftStripe = variant.headerStyle === 'left-stripe';
  const isMonogram = variant.headerStyle === 'monogram-badge' && !showPhoto && showDecorations;

  const headerBackground = isFullBand
    ? colors.primary
    : isTwoToneBanner || isBoxed
      ? colors.surface
      : undefined;

  const safePadTop = fullBleedPadding ? Math.max(20, fullBleedPadding.top) : 18;
  const safePadRight = fullBleedPadding ? Math.max(20, fullBleedPadding.right) : 18;
  const safePadLeft = fullBleedPadding ? Math.max(20, fullBleedPadding.left) : 18;

  const wrapperPadding = fullBleedPadding
    ? isRibbonAccent
      ? `${Math.max(16, safePadTop - 4)}px ${safePadRight}px 16px ${safePadLeft}px`
      : `${safePadTop}px ${safePadRight}px 18px ${safePadLeft}px`
    : isFullBand || isTwoToneBanner
      ? '16px 18px'
      : isBoxed
        ? '14px 16px'
        : isSplitContactBar
          ? '0'
          : isLeftStripe
            ? '4px 0 12px 14px'
            : '0 0 12px 0';

  const wrapperStyle: React.CSSProperties = {
    backgroundColor: headerBackground,
    border: isBoxed ? `1px solid ${colors.borders}` : undefined,
    borderTop: isRibbonAccent && showDecorations ? `6px solid ${colors.primary}` : undefined,
    borderLeft: isLeftStripe && showDecorations ? `3.5px solid ${colors.accent}` : undefined,
    borderBottom: isTwoToneBanner
      ? `2px solid ${colors.accent}`
      : !isFullBand && !isBoxed && !isSidebarHeader && !isSplitContactBar
        ? variant.dividerStyle === 'double-rule'
          ? `3px double ${colors.primary}`
          : `1px solid ${colors.dividers}`
        : undefined,
    padding: wrapperPadding,
    borderRadius:
      !fullBleedPadding && (isBoxed || isFullBand || isTwoToneBanner) ? '4px' : undefined,
    outline: isSelected ? `2px solid ${colors.accent}` : undefined,
    outlineOffset: isSelected ? '3px' : undefined,
    cursor: isInteractive ? 'pointer' : undefined,
    minWidth: 0,
  };

  return {
    isCentered,
    isSplit,
    isSplitContactBar,
    isFullBand,
    useInverseText,
    isMonogram,
    wrapperStyle,
    headerTextColor: useInverseText ? '#FFFFFF' : colors.headings,
    headlineColor: useInverseText
      ? 'rgba(255,255,255,0.88)'
      : resolveReadableAccentText(
          colors.accent,
          headerBackground ?? colors.background,
          colors.primary,
        ),
    contactColor: useInverseText ? 'rgba(255,255,255,0.88)' : colors.secondary,
    hairlineSepColor: useInverseText ? 'rgba(255,255,255,0.42)' : colors.dividers,
  };
}

export function HeaderPhoto({
  profile,
  design,
  colors,
  headingFamily,
  fullName,
  portraitAltTemplate,
  useInverseText,
  isPrint,
}: {
  profile: CareerProfile;
  design: CVDesignConfig;
  colors: CVColorConfig;
  headingFamily: string;
  fullName: string;
  portraitAltTemplate: string;
  useInverseText: boolean;
  isPrint: boolean;
}) {
  const { photoSettings } = design;
  const { photoConfig } = profile.personalDetails;
  const photoSrc = resolvePhotoSource(photoConfig);
  if (!photoSrc && isPrint) return null;
  const frameDim = getPhotoFrameDimensions(photoSettings.frame, photoSettings.sizePx);

  return (
    <div
      style={{
        width: `${frameDim.width}px`,
        height: `${frameDim.height}px`,
        borderRadius: frameDim.borderRadius,
        border:
          photoSettings.borderWidthPx > 0
            ? `${photoSettings.borderWidthPx}px solid ${
                useInverseText ? 'rgba(255,255,255,0.45)' : photoSettings.borderColor || colors.borders
              }`
            : undefined,
        overflow: 'hidden',
        flexShrink: 0,
        backgroundColor: useInverseText ? 'rgba(255,255,255,0.14)' : colors.surface,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {photoSrc ? (
        <img
          src={photoSrc}
          alt={photoConfig.alt || portraitAltTemplate.replace('{name}', fullName)}
          style={getPhotoImageStyle(photoSettings, photoConfig)}
        />
      ) : (
        <span
          style={{
            fontFamily: headingFamily,
            fontSize: `${Math.round(frameDim.width * 0.28)}px`,
            fontWeight: 600,
            color: useInverseText ? '#FFFFFF' : colors.muted,
          }}
        >
          {getInitials(fullName)}
        </span>
      )}
    </div>
  );
}
