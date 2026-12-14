import type { CVColorConfig, CVDesignConfig, SourceRef } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import { getLocalizedSectionTitle } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { CVSectionIcon } from '../cv-icons';
import { hexToRgba, isDarkHexColor } from '../core/color-utils';
import { resolveVisibility } from '../core/contact-and-proficiency';
import { buildSectionHeadingStyle, formatSourceBadgeText } from '../core/section-meta';

export function getSectionTitle(key: string, locale: AppLocale = 'en'): string {
  return getLocalizedSectionTitle(key, locale);
}

export function ProvenancePill({
  refs,
  design,
  colors,
  isPrint,
}: {
  refs?: SourceRef[];
  design: CVDesignConfig;
  colors: CVColorConfig;
  isPrint: boolean;
}) {
  if (isPrint || !design.showSourceBadges) return null;
  const text = formatSourceBadgeText(refs, design.documentLocale ?? 'en');
  if (!text) return null;
  const monoFamily = resolveCvFontFamily(design.typography.monoFont);
  return (
    <span
      style={{
        fontFamily: monoFamily,
        fontSize: '7pt',
        padding: '1px 5px',
        borderRadius: '9999px',
        backgroundColor: colors.surface,
        border: `1px solid ${colors.borders}`,
        color: colors.muted,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </span>
  );
}

export function SectionHeading({
  sectionKey,
  title,
  design,
  variant,
  colors,
}: {
  sectionKey: string;
  title: string;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
}) {
  const headingFamily = resolveCvFontFamily(design.typography.headingFont);
  const style = buildSectionHeadingStyle(design, variant, colors);
  const visibility = resolveVisibility(design);
  const showIcon =
    variant.showSectionIcons &&
    variant.iconStyle !== 'none' &&
    !design.atsFriendlyMode;
  const inverse = isDarkHexColor(colors.background);
  const iconTint = hexToRgba(colors.accent, 0.12);

  return (
    <div className="print-heading-keep" style={{ margin: '0 0 6px 0' }}>
      <h2
        style={{
          ...style,
          fontFamily: headingFamily,
          margin: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        {showIcon && (
          <CVSectionIcon
            sectionKey={sectionKey}
            iconStyle={variant.iconStyle}
            accentColor={colors.accent}
            tintColor={iconTint}
            inverse={inverse}
          />
        )}
        {!showIcon && variant.dividerStyle === 'accent-pip' && visibility.showDecorations && (
          <span
            aria-hidden="true"
            style={{
              display: 'inline-block',
              width: '6px',
              height: '6px',
              borderRadius: '1px',
              backgroundColor: colors.accent,
              flexShrink: 0,
            }}
          />
        )}
        <span>{title}</span>
      </h2>
      {variant.dividerStyle === 'accent-bar' && visibility.showDecorations && (
        <div
          aria-hidden="true"
          style={{
            width: '28px',
            height: '2.5px',
            borderRadius: '2px',
            backgroundColor: colors.accent,
            marginTop: '3px',
          }}
        />
      )}
    </div>
  );
}
