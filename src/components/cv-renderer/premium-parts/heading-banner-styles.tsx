import { contrastInkForBg } from '../renderer-utils';
import type { PremiumHeadingVariantProps } from './types';

/** Renders the right-aligned solid accent bar heading for Horizon templates. */
export function HorizonBarHeading({
  title,
  colors,
  headingFamily,
  headingPt,
}: PremiumHeadingVariantProps) {
  const fg = contrastInkForBg(colors.accent, '#FFFFFF', '#181613');
  return (
    <div
      className="print-heading-keep"
      style={{
        backgroundColor: colors.accent,
        color: fg,
        padding: '4px 12px',
        marginBottom: '8px',
        textAlign: 'right',
      }}
    >
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.18em',
          color: fg,
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}

/** Renders the framed outline box heading for Horizon sidebar sections. */
export function HorizonBoxedHeading({
  title,
  colors,
  headingFamily,
  headingPt,
}: PremiumHeadingVariantProps) {
  return (
    <div
      className="print-heading-keep"
      style={{
        border: `1.5px solid ${colors.accent}`,
        padding: '4px 10px',
        textAlign: 'center',
        marginBottom: '9px',
      }}
    >
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          color: '#FFFFFF',
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}

/** Renders the rounded-corner accent tab heading for Bronze templates. */
export function BronzeTabHeading({
  title,
  colors,
  headingFamily,
  headingPt,
}: PremiumHeadingVariantProps) {
  const fg = contrastInkForBg(colors.accent, '#FFFFFF', '#181613');
  return (
    <div
      className="print-heading-keep"
      style={{
        backgroundColor: colors.accent,
        color: fg,
        padding: '4px 14px',
        borderTopRightRadius: '10px',
        marginBottom: '8px',
        display: 'inline-block',
        minWidth: '58%',
      }}
    >
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 700,
          color: fg,
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}

/** Renders the compact uppercase heading with a short accent underline bar. */
export function NoirBarHeading({
  title,
  design,
  colors,
  headingFamily,
}: PremiumHeadingVariantProps) {
  return (
    <div className="print-heading-keep" style={{ marginBottom: '8px' }}>
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${Math.max(8, design.typography.fontSizePt * 0.9)}pt`,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          color: colors.headings,
          margin: 0,
        }}
      >
        {title}
      </h2>
      <div
        aria-hidden="true"
        style={{
          width: '26px',
          height: '2.5px',
          backgroundColor: colors.accent,
          marginTop: '4px',
          borderRadius: '2px',
        }}
      />
    </div>
  );
}

/** Renders the asymmetric beveled ribbon heading for Facet templates. */
export function FacetRibbonHeading({
  title,
  colors,
  headingFamily,
  headingPt,
}: PremiumHeadingVariantProps) {
  const fg = contrastInkForBg(colors.accent, '#FFFFFF', '#181613');
  return (
    <div
      className="print-heading-keep"
      style={{
        backgroundColor: colors.accent,
        color: fg,
        padding: '5px 14px',
        borderRadius: '14px 0 14px 0',
        textAlign: 'center',
        marginBottom: '10px',
      }}
    >
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: fg,
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}
