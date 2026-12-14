import type * as React from 'react';
import type { CVColorConfig, CVDesignConfig, UniversalCloneSpec } from '@/types';
import type { UniversalZoneHeadingStyle } from '@/types/universal-clone';
import { resolveCvFontFamily } from '@/lib/fonts';
import {
  AccentTextUnderlineZoneHeading,
  AccentUnderlineZoneHeading,
  CenteredCleanZoneHeading,
  DashedDarkZoneHeading,
  PillZoneHeading,
  SolidBarZoneHeading,
  type ZoneHeadingRenderArgs,
} from './zone-heading-styles';

export interface UniversalZoneHeadingProps {
  sectionKey: string;
  title: string;
  styleType: UniversalZoneHeadingStyle;
  design: CVDesignConfig;
  colors: CVColorConfig;
  paperBg: string;
  headingColorRole: UniversalCloneSpec['headingColorRole'];
  inverse: boolean;
  compact?: boolean;
  sidebarHeadingAlign?: UniversalCloneSpec['sidebarHeadingAlign'];
  pillInk?: UniversalCloneSpec['pillInk'];
}

/** Renders per-zone section headings (`pill`, `solid-bar`, `accent-text-underline`, `centered-clean`, etc.). */
export function UniversalZoneHeading({
  sectionKey,
  title,
  styleType,
  design,
  colors,
  paperBg,
  headingColorRole,
  inverse,
  compact = false,
  sidebarHeadingAlign,
  pillInk,
}: UniversalZoneHeadingProps) {
  const headingFamily = resolveCvFontFamily(design.typography.headingFont);
  const headingPt = compact
    ? Math.max(8, design.typography.fontSizePt * 0.88)
    : Math.max(8.5, design.typography.fontSizePt * 0.96);

  const baseTextStyle: React.CSSProperties = {
    fontFamily: headingFamily,
    fontSize: `${headingPt}pt`,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: compact ? '0.045em' : '0.07em',
    margin: 0,
    lineHeight: 1.2,
    overflowWrap: 'break-word',
  };

  const args: ZoneHeadingRenderArgs = {
    sectionKey,
    title,
    design,
    colors,
    paperBg,
    headingColorRole,
    inverse,
    compact,
    sidebarHeadingAlign,
    pillInk,
    showIcon: !design.atsFriendlyMode,
    headingPt,
    baseTextStyle,
  };

  if (styleType === 'pill') return <PillZoneHeading {...args} />;
  if (styleType === 'solid-bar') return <SolidBarZoneHeading {...args} />;
  if (styleType === 'accent-text-underline') return <AccentTextUnderlineZoneHeading {...args} />;
  if (styleType === 'centered-clean') return <CenteredCleanZoneHeading {...args} />;
  if (styleType === 'accent-underline') return <AccentUnderlineZoneHeading {...args} />;
  if (styleType === 'dashed-dark') return <DashedDarkZoneHeading {...args} />;

  const isCentered = compact && sidebarHeadingAlign === 'center';
  const ruleColor =
    styleType === 'underline' || styleType === 'interlocking-card'
      ? inverse
        ? 'rgba(255,255,255,0.34)'
        : colors.primary
      : inverse
        ? 'rgba(255,255,255,0.24)'
        : colors.dividers;

  return (
    <div
      className="print-heading-keep"
      style={{
        borderBottom: `${styleType === 'underline' ? '1.5px' : '1px'} solid ${ruleColor}`,
        paddingBottom: '4px',
        marginBottom: '8px',
        textAlign: isCentered ? 'center' : undefined,
      }}
    >
      <h2
        style={{
          ...baseTextStyle,
          textTransform: styleType === 'clean' ? design.typography.sectionHeadingTransform : 'uppercase',
          letterSpacing: compact
            ? '0.045em'
            : `${Math.max(0.06, design.typography.headingLetterSpacingEm + 0.04)}em`,
          color: inverse ? '#FFFFFF' : colors.headings,
        }}
      >
        {title}
      </h2>
    </div>
  );
}
