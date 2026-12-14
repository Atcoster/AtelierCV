import type { UniversalHeaderBox } from '@/types';
import { getInteractiveProps } from '../premium-parts';
import { ContactStack } from '../premium-parts/contact-stack';
import type { PremiumVariantContext } from '../premium-variants/types';
import { isDarkHexColor } from '../renderer-utils';
import { resolveReadableAccentText } from '../sheet-backdrop-utils';

export interface UniversalZoneHeaderProps {
  ctx: PremiumVariantContext;
  headerBox: UniversalHeaderBox;
  surfaceBgHex: string;
  includeBannerSummary?: boolean;
  showInlineContacts?: boolean;
}

/** Renders the CV name, headline, and optional top-banner summary/contact strip with WCAG contrast. */
export function UniversalZoneHeader({
  ctx,
  headerBox,
  surfaceBgHex,
  includeBannerSummary = false,
  showInlineContacts = true,
}: UniversalZoneHeaderProps) {
  const { colors, typography } = ctx.design;
  const { NameTag } = ctx;
  const isDarkSurface = surfaceBgHex ? isDarkHexColor(surfaceBgHex) : headerBox.isDark;
  const headingColor = isDarkSurface ? '#FFFFFF' : colors.headings;
  const mutedColor = isDarkSurface ? 'rgba(255,255,255,0.84)' : colors.muted;
  const summaryColor = isDarkSurface ? 'rgba(255,255,255,0.92)' : colors.body;
  const accentNameColor = isDarkSurface
    ? '#FFFFFF'
    : resolveReadableAccentText(colors.accent, surfaceBgHex, colors.primary);
  const basePt = typography.fontSizePt * typography.headingScale * 1.48;
  const lastWeight = headerBox.nameStyle === 'weight-contrast' ? 300 : 800;
  const lastColor =
    headerBox.nameStyle === 'weight-contrast' || headerBox.nameStyle === 'solid'
      ? headingColor
      : headerBox.nameStyle === 'two-tone-accent'
        ? accentNameColor
        : headerBox.twoToneName
          ? accentNameColor
          : headingColor;

  return (
    <div
      {...getInteractiveProps(
        'personalDetails',
        ctx.docLabels.micro.personalDetailsLabel,
        ctx.isPrint,
        ctx.onSelectSection,
        ctx.docLocale,
      )}
      style={{
        textAlign: headerBox.align,
        cursor: ctx.isInteractive ? 'pointer' : undefined,
        visibility: ctx.isContinuationPage ? 'hidden' : undefined,
        pointerEvents: ctx.isContinuationPage ? 'none' : undefined,
      }}
      aria-hidden={ctx.isContinuationPage || undefined}
    >
      <NameTag
        style={{
          fontFamily: ctx.headingFamily,
          fontSize: `${Math.round(basePt * 10) / 10}pt`,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.03em',
          color: headingColor,
          margin: 0,
          lineHeight: 1.08,
        }}
      >
        <span style={{ fontWeight: 800, color: headingColor }}>{ctx.firstPart}</span>{' '}
        {ctx.lastPart && (
          <span style={{ fontWeight: lastWeight, color: lastColor }}>
            {ctx.lastPart}
          </span>
        )}
      </NameTag>
      {ctx.headline && (
        <p
          style={{
            margin: '4px 0 0 0',
            fontSize: `${Math.max(7.8, typography.fontSizePt * 0.86)}pt`,
            fontWeight: 500,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            color: mutedColor,
          }}
        >
          {ctx.headline}
        </p>
      )}
      {includeBannerSummary && ctx.profile.summary.trim() && (
        <p
          style={{
            margin: '7px 0 0 0',
            fontSize: `${Math.max(7.6, typography.fontSizePt * 0.84)}pt`,
            lineHeight: 1.35,
            color: summaryColor,
          }}
        >
          {ctx.profile.summary.trim().length > 220
            ? `${ctx.profile.summary.trim().slice(0, 217).trimEnd()}...`
            : ctx.profile.summary.trim()}
        </p>
      )}
      {includeBannerSummary && showInlineContacts && ctx.contacts.length > 0 && (
        <div style={{ marginTop: '8px' }}>
          <ContactStack
            contacts={ctx.contacts}
            variant={ctx.variant}
            colors={isDarkSurface ? ctx.darkRailColors : colors}
            isPrint={ctx.isPrint}
            isInteractive={ctx.isInteractive}
            inverse={isDarkSurface}
            horizontal
            badgeShape="circle"
            fontSizePt={typography.fontSizePt * 0.78}
            locale={ctx.docLocale}
          />
        </div>
      )}
    </div>
  );
}
