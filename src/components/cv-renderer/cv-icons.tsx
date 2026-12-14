import * as React from 'react';
import type { IconVariantStyle } from '@/lib/templates';
import { contrastInkForBg } from './core/color-utils';
import {
  inferContactIconType,
  pickContactGlyph,
  pickSectionGlyph,
  type ContactIconType,
  type IconBadgeShape,
} from './core/icon-glyphs';

export { inferContactIconType, type ContactIconType, type IconBadgeShape };

function resolveBadgeRadius(shape: IconBadgeShape, size: 'sm' | 'md' | 'lg'): string {
  if (shape === 'leaf') return '8px 8px 8px 0px';
  if (shape === 'circle') return '9999px';
  return size === 'md' || size === 'lg' ? '4px' : '9999px';
}

export function CVStyledIconBadge({
  style,
  accentColor,
  tintColor,
  inverse = false,
  size = 'sm',
  shape = 'rounded',
  children,
}: {
  style: IconVariantStyle;
  accentColor: string;
  tintColor: string;
  inverse?: boolean;
  size?: 'sm' | 'md' | 'lg';
  shape?: IconBadgeShape;
  children: React.ReactNode;
}) {
  if (style === 'none') return null;

  const boxPx = size === 'lg' ? 22 : size === 'md' ? 18 : 15;
  const radius = resolveBadgeRadius(shape, size);

  if (style === 'minimal') {
    return (
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: inverse ? 'rgba(255,255,255,0.92)' : accentColor,
          flexShrink: 0,
        }}
      >
        {children}
      </span>
    );
  }

  if (style === 'solid-accent') {
    const fg = inverse
      ? '#FFFFFF'
      : contrastInkForBg(accentColor, '#FFFFFF', '#181613');
    return (
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: `${boxPx}px`,
          height: `${boxPx}px`,
          borderRadius: radius,
          backgroundColor: inverse ? 'rgba(255,255,255,0.22)' : accentColor,
          color: fg,
          flexShrink: 0,
        }}
      >
        {children}
      </span>
    );
  }

  // filled-badge
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: `${boxPx}px`,
        height: `${boxPx}px`,
        borderRadius: radius,
        backgroundColor: inverse ? 'rgba(255,255,255,0.16)' : tintColor,
        color: inverse ? '#FFFFFF' : accentColor,
        flexShrink: 0,
      }}
    >
      {children}
    </span>
  );
}

export function CVContactIcon({
  type,
  iconStyle,
  accentColor,
  tintColor,
  inverse = false,
  size = 'sm',
  shape = 'rounded',
}: {
  type: ContactIconType;
  iconStyle: IconVariantStyle;
  accentColor: string;
  tintColor: string;
  inverse?: boolean;
  size?: 'sm' | 'md' | 'lg';
  shape?: IconBadgeShape;
}) {
  if (iconStyle === 'none') return null;
  const glyphSize =
    iconStyle === 'minimal' ? (size === 'lg' ? 13 : 11) : size === 'lg' ? 11.5 : 9.5;
  return (
    <CVStyledIconBadge
      style={iconStyle}
      accentColor={accentColor}
      tintColor={tintColor}
      inverse={inverse}
      size={size}
      shape={shape}
    >
      {pickContactGlyph(type, glyphSize)}
    </CVStyledIconBadge>
  );
}

export function CVSectionIcon({
  sectionKey,
  iconStyle,
  accentColor,
  tintColor,
  inverse = false,
  size = 'md',
  shape = 'rounded',
}: {
  sectionKey: string;
  iconStyle: IconVariantStyle;
  accentColor: string;
  tintColor: string;
  inverse?: boolean;
  size?: 'sm' | 'md' | 'lg';
  shape?: IconBadgeShape;
}) {
  if (iconStyle === 'none') return null;
  const glyphSize =
    iconStyle === 'minimal' ? 12.5 : size === 'lg' ? 12 : 10.5;
  return (
    <CVStyledIconBadge
      style={iconStyle}
      accentColor={accentColor}
      tintColor={tintColor}
      inverse={inverse}
      size={size}
      shape={shape}
    >
      {pickSectionGlyph(sectionKey, glyphSize)}
    </CVStyledIconBadge>
  );
}
