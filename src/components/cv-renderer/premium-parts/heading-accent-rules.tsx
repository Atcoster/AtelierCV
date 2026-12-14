import { hexToRgba } from '../renderer-utils';
import type { PremiumHeadingVariantProps } from './types';

/** Renders the crisp accent-underlined heading for Teal templates. */
export function TealRuleHeading({
  title,
  colors,
  headingFamily,
  headingPt,
  inverse,
}: PremiumHeadingVariantProps) {
  return (
    <div
      className="print-heading-keep"
      style={{
        borderBottom: `1.5px solid ${inverse ? 'rgba(255,255,255,0.45)' : colors.accent}`,
        paddingBottom: '3px',
        marginBottom: '7px',
      }}
    >
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: inverse ? '#FFFFFF' : colors.headings,
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}

/** Renders the diamond-prefixed trailing-rule heading for Obsidian Gilt templates. */
export function GiltRuleHeading({
  title,
  colors,
  visibility,
  headingFamily,
  headingPt,
  inverse,
}: PremiumHeadingVariantProps) {
  return (
    <div className="print-heading-keep" style={{ marginBottom: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
        {visibility.showDecorations && (
          <span
            aria-hidden="true"
            style={{
              width: '5.5px',
              height: '5.5px',
              backgroundColor: colors.accent,
              transform: 'rotate(45deg)',
              flexShrink: 0,
            }}
          />
        )}
        <h2
          style={{
            fontFamily: headingFamily,
            fontSize: `${headingPt}pt`,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.12em',
            color: inverse ? '#FFFFFF' : colors.headings,
            margin: 0,
          }}
        >
          {title}
        </h2>
        <span
          aria-hidden="true"
          style={{
            flex: 1,
            height: '1px',
            backgroundColor: inverse ? 'rgba(255,255,255,0.28)' : hexToRgba(colors.accent, 0.42),
          }}
        />
      </div>
    </div>
  );
}

/** Renders the vertical-tick editorial heading with bottom divider. */
export function AvantEditorialHeading({
  title,
  colors,
  visibility,
  headingFamily,
  headingPt,
}: PremiumHeadingVariantProps) {
  return (
    <div
      className="print-heading-keep"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        borderBottom: `1px solid ${colors.dividers}`,
        paddingBottom: '4px',
        marginBottom: '8px',
      }}
    >
      {visibility.showDecorations && (
        <span
          aria-hidden="true"
          style={{
            width: '3.5px',
            height: '13px',
            backgroundColor: colors.accent,
            flexShrink: 0,
          }}
        />
      )}
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.14em',
          color: colors.headings,
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}
