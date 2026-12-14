import { CVSectionIcon } from '../cv-icons';
import { hexToRgba } from '../renderer-utils';
import type { PremiumHeadingVariantProps } from './types';

/** Renders the clone-dashed uppercase section heading. */
export function CloneDashedHeading({
  title,
  design,
  headingFamily,
  inverse,
}: PremiumHeadingVariantProps) {
  return (
    <div className="print-heading-keep" style={{ marginBottom: '9px' }}>
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${Math.max(8.8, design.typography.fontSizePt * 0.98)}pt`,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: inverse ? '#FFFFFF' : '#4A4A4F',
          margin: 0,
          lineHeight: 1.2,
        }}
      >
        {title}
      </h2>
    </div>
  );
}

/** Renders the aurelia-circle heading with optional circular section icon and accent rule. */
export function AureliaCircleHeading({
  sectionKey,
  title,
  colors,
  headingFamily,
  headingPt,
  showIcon,
  inverse,
}: PremiumHeadingVariantProps) {
  const titleColor = inverse ? colors.accent : colors.headings;
  return (
    <div className="print-heading-keep" style={{ marginBottom: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {showIcon && (
          <CVSectionIcon
            sectionKey={sectionKey}
            iconStyle="solid-accent"
            accentColor={colors.accent}
            tintColor={hexToRgba(colors.accent, 0.16)}
            size="lg"
            shape="circle"
          />
        )}
        <div style={{ flex: 1 }}>
          <h2
            style={{
              fontFamily: headingFamily,
              fontSize: `${headingPt}pt`,
              fontWeight: 700,
              color: titleColor,
              margin: 0,
              letterSpacing: '0.01em',
            }}
          >
            {title}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', marginTop: '3px' }}>
            <span style={{ width: '24px', height: '2.5px', backgroundColor: colors.accent, borderRadius: '2px' }} />
            <span
              style={{
                flex: 1,
                height: '1px',
                backgroundColor: inverse ? 'rgba(255,255,255,0.2)' : colors.dividers,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Renders the Baxter heading with a solid accent circle icon centered on the vertical spine. */
export function BaxterPillHeading({
  sectionKey,
  title,
  colors,
  headingFamily,
  headingPt,
  showIcon,
  inverse,
}: PremiumHeadingVariantProps) {
  return (
    <div
      className="print-heading-keep"
      style={{
        display: 'flex',
        alignItems: 'center',
        marginBottom: '10px',
        paddingBottom: !inverse ? '4px' : undefined,
        borderBottom: !inverse ? `1px solid ${colors.dividers}` : undefined,
        position: 'relative',
      }}
    >
      {showIcon && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '-22.75px',
            top: !inverse ? 'calc(50% - 2px)' : '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 2,
            display: 'inline-flex',
          }}
        >
          <CVSectionIcon
            sectionKey={sectionKey}
            iconStyle="solid-accent"
            accentColor={colors.accent}
            tintColor={hexToRgba(colors.accent, 0.15)}
            size="lg"
            shape="circle"
          />
        </span>
      )}
      <h2
        style={{
          fontFamily: headingFamily,
          fontSize: `${headingPt}pt`,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: inverse ? '#FFFFFF' : colors.headings,
          margin: 0,
        }}
      >
        {title}
      </h2>
    </div>
  );
}
