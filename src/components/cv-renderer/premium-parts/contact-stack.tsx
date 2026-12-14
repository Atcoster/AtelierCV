import * as React from 'react';
import type { CVColorConfig } from '@/types';
import { getLocalizedCvDocumentLabels } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { CVContactIcon, inferContactIconType, type IconBadgeShape } from '../cv-icons';
import { resolveReadableAccentText } from '../core/contrast-utils';
import { hexToRgba, isDarkHexColor, type ContactEntry } from '../renderer-utils';

export interface ContactStackProps {
  contacts: ContactEntry[];
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isPrint: boolean;
  isInteractive: boolean;
  inverse?: boolean;
  badgeShape?: IconBadgeShape;
  showFieldLabels?: boolean;
  labelColor?: string;
  spineDotColor?: string;
  horizontal?: boolean;
  fontSizePt?: number;
  locale?: AppLocale;
}

/** Renders the vertical or horizontal contact block for premium CV templates. */
export function ContactStack({
  contacts,
  variant,
  colors,
  isPrint,
  isInteractive,
  inverse = false,
  badgeShape = 'rounded',
  showFieldLabels = false,
  labelColor,
  spineDotColor,
  horizontal = false,
  fontSizePt = 8.4,
  locale = 'en',
}: ContactStackProps) {
  if (contacts.length === 0) return null;
  const showIcons = variant.showContactIcons && variant.iconStyle !== 'none';
  const iconTint = hexToRgba(colors.accent, 0.14);
  const labels = getLocalizedCvDocumentLabels(locale).contacts;

  const labelForKey = (key: string, contactLabel: string) => {
    if (key === 'email') return labels.email;
    if (key === 'phone') return labels.phone;
    if (key === 'location') return labels.location;
    const inferred = inferContactIconType(key, contactLabel);
    if (inferred === 'linkedin') return labels.linkedin;
    if (inferred === 'github') return labels.github;
    if (contactLabel.toLowerCase().includes('portfolio') || contactLabel.toLowerCase().includes('archive')) {
      return labels.portfolio;
    }
    return labels.website;
  };

  const horizontalCols =
    contacts.length <= 1
      ? 1
      : contacts.length === 2 || contacts.length === 4
        ? 2
        : 3;

  const containerStyle: React.CSSProperties = horizontal
    ? {
        display: 'grid',
        gridTemplateColumns:
          horizontalCols === 1
            ? 'minmax(0, 1fr)'
            : `repeat(${horizontalCols}, minmax(0, 1fr))`,
        columnGap: '16px',
        rowGap: showFieldLabels ? '7px' : '5px',
        alignItems: showFieldLabels ? 'start' : 'center',
        fontSize: `${Math.max(7.6, fontSizePt)}pt`,
        color: inverse ? 'rgba(255,255,255,0.88)' : colors.body,
        minWidth: 0,
      }
    : {
        display: 'flex',
        flexDirection: 'column',
        gap: showFieldLabels ? '6px' : '5px',
        fontSize: `${Math.max(7.6, fontSizePt)}pt`,
        color: inverse ? 'rgba(255,255,255,0.9)' : colors.body,
        minWidth: 0,
      };

  const forceInverseIcon =
    inverse && (variant.iconStyle === 'minimal' || isDarkHexColor(colors.accent));

  return (
    <div style={containerStyle}>
      {contacts.map((item) => {
        const iconType = inferContactIconType(item.key, item.label);
        const textNode =
          item.href && !isInteractive && !isPrint ? (
            <a
              href={item.href}
              style={{
                color: 'inherit',
                textDecoration: 'none',
                overflowWrap: 'anywhere',
                wordBreak: 'break-word',
                minWidth: 0,
              }}
            >
              {item.label}
            </a>
          ) : (
            <span style={{ overflowWrap: 'anywhere', wordBreak: 'break-word', minWidth: 0 }}>
              {item.label}
            </span>
          );

        return (
          <div
            key={item.key}
            style={{
              display: 'flex',
              alignItems: showFieldLabels ? 'flex-start' : 'center',
              gap: '7px',
              position: 'relative',
              minWidth: 0,
            }}
          >
            {spineDotColor && (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '-22.75px',
                  top: '5px',
                  transform: 'translateX(-50%)',
                  width: '6.5px',
                  height: '6.5px',
                  borderRadius: '9999px',
                  backgroundColor: spineDotColor,
                }}
              />
            )}
            {showIcons && (
              <CVContactIcon
                type={iconType}
                iconStyle={variant.iconStyle}
                accentColor={spineDotColor && inverse ? '#FFFFFF' : colors.accent}
                tintColor={iconTint}
                inverse={spineDotColor && inverse ? false : forceInverseIcon}
                size={badgeShape === 'leaf' ? 'md' : 'sm'}
                shape={badgeShape}
              />
            )}
            {showFieldLabels ? (
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '7.2pt',
                    fontWeight: 600,
                    color: resolveReadableAccentText(
                      labelColor ?? colors.accent,
                      colors.background,
                      colors.headings,
                    ),
                    lineHeight: 1.15,
                  }}
                >
                  {labelForKey(item.key, item.label)}
                </div>
                <div style={{ lineHeight: 1.25 }}>{textNode}</div>
              </div>
            ) : (
              <div style={{ minWidth: 0, lineHeight: 1.28 }}>{textNode}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
