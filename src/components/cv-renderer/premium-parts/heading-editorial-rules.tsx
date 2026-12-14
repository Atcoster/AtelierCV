import type { PremiumHeadingVariantProps } from './types';

/** Renders the double-ruled heading with trailing dot for Botanical Atelier templates. */
export function BotanicalRuleHeading({
  title,
  colors,
  visibility,
  headingFamily,
  headingPt,
  inverse,
}: PremiumHeadingVariantProps) {
  return (
    <div
      className="print-heading-keep"
      style={{
        borderBottom: `3px double ${inverse ? 'rgba(255,255,255,0.38)' : colors.dividers}`,
        paddingBottom: '4px',
        marginBottom: '9px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px',
      }}
    >
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${Math.max(8.8, headingPt * 1.04)}pt`,
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: inverse ? '#FFFFFF' : colors.primary,
          margin: 0,
        }}
      >
        {title}
      </h2>
      {visibility.showDecorations && (
        <span
          aria-hidden="true"
          style={{
            width: '5px',
            height: '5px',
            borderRadius: '9999px',
            border: `1px solid ${colors.accent}`,
            flexShrink: 0,
          }}
        />
      )}
    </div>
  );
}

/** Renders the vertical accent tick and divider rule heading for Sapphire Executive templates. */
export function SapphireTickHeading({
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
        borderBottom: `1.5px solid ${colors.dividers}`,
        paddingBottom: '4px',
        marginBottom: '8px',
        display: 'flex',
        alignItems: 'center',
        gap: '7px',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: '3px',
          height: '13px',
          borderRadius: '1px',
          backgroundColor: colors.accent,
          flexShrink: 0,
        }}
      />
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.09em',
          color: inverse ? '#FFFFFF' : colors.primary,
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}

/** Renders the default clean-line / ivory-rule section heading. */
export function CleanLineHeading({
  title,
  design,
  colors,
  headingFamily,
  headingPt,
  inverse,
}: PremiumHeadingVariantProps) {
  return (
    <div
      className="print-heading-keep"
      style={{
        borderBottom: `1px solid ${inverse ? 'rgba(255,255,255,0.35)' : colors.dividers}`,
        paddingBottom: '4px',
        marginBottom: '7px',
      }}
    >
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 700,
          textTransform: design.typography.sectionHeadingTransform,
          letterSpacing: `${Math.max(0.06, design.typography.headingLetterSpacingEm + 0.04)}em`,
          color: inverse ? '#FFFFFF' : colors.headings,
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}
