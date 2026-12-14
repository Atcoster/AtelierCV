import type { CareerProfile, CVDesignConfig } from '@/types';
import { getLocalizedCvDocumentLabels } from '@/lib/i18n/cv-labels';
import { resolveReadableAccentText, pickHigherContrastInk } from '../core/contrast-utils';
import {
  getInitials,
  getPhotoFrameDimensions,
  getPhotoImageStyle,
  hexToRgba,
  resolvePhotoSource,
} from '../renderer-utils';

export interface PremiumPortraitProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  isPrint?: boolean;
  headingFamily: string;
  defaultSizePx: number;
  borderRadiusOverride?: string;
  outerRingColor?: string;
  innerBgColor: string;
  borderColorOverride?: string;
  borderWidthOverride?: number;
}

/** Renders the styled CV portrait frame or initials fallback badge. */
export function PremiumPortrait({
  profile,
  design,
  headingFamily,
  defaultSizePx,
  borderRadiusOverride,
  outerRingColor,
  innerBgColor,
  borderColorOverride,
  borderWidthOverride,
}: PremiumPortraitProps) {
  const { photoSettings } = design;
  const showPhoto =
    photoSettings.enabled && photoSettings.frame !== 'none' && !design.atsFriendlyMode;
  if (!showPhoto) return null;

  const photoSrc = resolvePhotoSource(profile.personalDetails.photoConfig);

  const docLabels = getLocalizedCvDocumentLabels(design.documentLocale ?? 'en');
  const fullName = profile.personalDetails.fullName.trim() || docLabels.yourName;
  const effectiveSize = photoSettings.sizePx || defaultSizePx;
  const dim = getPhotoFrameDimensions(
    photoSettings.frame === 'none' ? 'circle' : photoSettings.frame,
    effectiveSize,
  );
  const borderWidth = borderWidthOverride ?? photoSettings.borderWidthPx ?? 3;
  const borderColor = borderColorOverride ?? photoSettings.borderColor ?? design.colors.accent;
  const radius = borderRadiusOverride ?? dim.borderRadius;

  return (
    <div
      style={{
        display: 'inline-flex',
        padding: outerRingColor ? '4px' : undefined,
        borderRadius: radius,
        backgroundColor: outerRingColor,
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: `${dim.width}px`,
          height: `${dim.height}px`,
          borderRadius: radius,
          border: borderWidth > 0 ? `${borderWidth}px solid ${borderColor}` : undefined,
          overflow: 'hidden',
          backgroundColor: innerBgColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {photoSrc ? (
          <img
            src={photoSrc}
            alt={
              profile.personalDetails.photoConfig.alt ||
              docLabels.micro.portraitAlt.replace('{name}', fullName)
            }
            style={getPhotoImageStyle(photoSettings, profile.personalDetails.photoConfig)}
          />
        ) : (
          <span
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(dim.width * 0.28)}px`,
              fontWeight: 700,
              color: resolveReadableAccentText(
                design.colors.accent,
                innerBgColor,
                pickHigherContrastInk(innerBgColor),
              ),
            }}
          >
            {getInitials(fullName)}
          </span>
        )}
      </div>
    </div>
  );
}

export interface PremiumMonogramBadgeProps {
  fullName: string;
  headingFamily: string;
  accentColor: string;
  textColor: string;
  bgColor: string;
  sizePx?: number;
}

/** Renders a double-bordered square monogram badge with user initials. */
export function PremiumMonogramBadge({
  fullName,
  headingFamily,
  accentColor,
  textColor,
  bgColor,
  sizePx = 56,
}: PremiumMonogramBadgeProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
        borderRadius: '4px',
        border: `1.5px solid ${accentColor}`,
        padding: '3px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '2px',
          border: `1px solid ${hexToRgba(accentColor, 0.45)}`,
          backgroundColor: bgColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: headingFamily,
          fontSize: `${Math.round(sizePx * 0.34)}px`,
          fontWeight: 700,
          letterSpacing: '0.08em',
          color: textColor,
        }}
      >
        {getInitials(fullName)}
      </div>
    </div>
  );
}
