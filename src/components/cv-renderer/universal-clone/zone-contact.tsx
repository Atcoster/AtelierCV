import { Phone } from 'lucide-react';
import type { ContentColumnBox, CVColorConfig, UniversalCloneSpec } from '@/types';
import type { UniversalZoneHeadingStyle } from '@/types/universal-clone';
import { inferContactIconType, pickContactGlyph } from '../core/icon-glyphs';
import { ContactStack } from '../premium-parts';
import { PremiumWrappedSection } from '../premium-variants/contact-block';
import type { PremiumVariantContext } from '../premium-variants/types';
import { isDarkHexColor } from '../renderer-utils';
import { pickPillColors } from './color-helpers';
import { UniversalZoneHeading } from './zone-headings';

const RIGHT_PILL_ORDER: Record<string, number> = {
  phone: 0,
  email: 1,
  website: 2,
  location: 3,
};

/** Renders the per-zone contact block (`right-vertical-pill` or `standard` with sidebar divider). */
export function UniversalZoneContact({
  ctx,
  spec,
  col,
  headingStyle,
  secColors,
  paperBg,
}: {
  ctx: PremiumVariantContext;
  spec: UniversalCloneSpec;
  col: ContentColumnBox;
  headingStyle: UniversalZoneHeadingStyle;
  secColors: CVColorConfig;
  paperBg: string;
}) {
  if (ctx.contacts.length === 0) return null;
  const { colors, typography } = ctx.design;

  if (spec.contactLayout === 'right-vertical-pill') {
    const { bg: pillBg, ink: pillInk } = pickPillColors(colors.accent, spec.pillInk);
    const ordered = [...ctx.contacts].sort(
      (a, b) => (RIGHT_PILL_ORDER[a.key] ?? 9) - (RIGHT_PILL_ORDER[b.key] ?? 9),
    );
    const ruleColor = col.isDark
      ? 'rgba(255,255,255,0.34)'
      : spec.sidebarDividerColorRole === 'dividers'
        ? colors.dividers
        : colors.primary;
    const iconColor = col.isDark ? pillBg : colors.primary;

    return (
      <PremiumWrappedSection ctx={ctx} sectionKey="personalDetails" label={ctx.docLabels.micro.contactDetailsLabel}>
        <div
          style={{
            display: 'flex',
            alignItems: 'stretch',
            justifyContent: 'flex-end',
            gap: '10px',
            paddingBottom: '12px',
            borderBottom: `1.5px solid ${ruleColor}`,
          }}
        >
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: '4px',
              textAlign: 'right',
              fontSize: `${Math.max(7.4, typography.fontSizePt * 0.8)}pt`,
              color: secColors.body,
            }}
          >
            {ordered.map((item) => {
              const iconType = inferContactIconType(item.key, item.label);
              const lineStyle = {
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap' as const,
                minWidth: 0,
                color: 'inherit',
                textDecoration: 'none',
              };
              return (
                <div
                  key={item.key}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', minWidth: 0 }}
                >
                  {item.href && !ctx.isInteractive && !ctx.isPrint ? (
                    <a href={item.href} style={lineStyle}>{item.label}</a>
                  ) : (
                    <span style={lineStyle}>{item.label}</span>
                  )}
                  <span style={{ color: iconColor, display: 'inline-flex', flexShrink: 0 }} aria-hidden="true">
                    {pickContactGlyph(iconType, 10)}
                  </span>
                </div>
              );
            })}
          </div>
          <div
            style={{
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
              borderRadius: '9999px',
              backgroundColor: pillBg,
              color: pillInk,
              padding: '10px 6px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              fontFamily: ctx.headingFamily,
              fontSize: `${Math.max(7.2, typography.fontSizePt * 0.8)}pt`,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <Phone width={10} height={10} strokeWidth={2.2} aria-hidden="true" />
            <span>{ctx.contactTitle}</span>
          </div>
        </div>
      </PremiumWrappedSection>
    );
  }

  const lightRuleColor = spec.sidebarDividerColorRole === 'primary' ? colors.primary : colors.dividers;
  const dividerStyle =
    spec.sidebarDividerStyle === 'none'
      ? undefined
      : col.isDark
        ? `1px ${spec.sidebarDividerStyle === 'dashed' ? 'dashed' : 'solid'} ${spec.sidebarDividerStyle === 'dashed' ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.22)'}`
        : `1.5px ${spec.sidebarDividerStyle === 'dashed' ? 'dashed' : 'solid'} ${lightRuleColor}`;

  return (
    <PremiumWrappedSection ctx={ctx} sectionKey="personalDetails" label={ctx.docLabels.micro.contactDetailsLabel}>
      <div style={{ paddingBottom: dividerStyle ? '11px' : undefined, borderBottom: dividerStyle }}>
        <UniversalZoneHeading
          sectionKey="summary"
          title={ctx.contactTitle}
          styleType={headingStyle}
          design={ctx.design}
          colors={secColors}
          paperBg={paperBg}
          headingColorRole={spec.headingColorRole}
          inverse={col.isDark}
          compact={spec.columns === 2}
          sidebarHeadingAlign={spec.sidebarHeadingAlign}
          pillInk={spec.pillInk}
        />
        <ContactStack
          contacts={ctx.contacts}
          variant={ctx.variant}
          colors={secColors}
          isPrint={ctx.isPrint}
          isInteractive={ctx.isInteractive}
          inverse={col.isDark && isDarkHexColor(secColors.background)}
          badgeShape="circle"
          fontSizePt={typography.fontSizePt * 0.83}
          locale={ctx.docLocale}
        />
      </div>
    </PremiumWrappedSection>
  );
}
