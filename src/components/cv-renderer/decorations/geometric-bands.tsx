import { hexToRgba } from '../renderer-utils';

/** Top or bottom polygonal geometric accent band for Facet-style templates. */
export function FacetGeometricBand({
  position,
  primaryColor,
  accentColor,
}: {
  position: 'top' | 'bottom';
  primaryColor: string;
  accentColor: string;
}) {
  const lightTone = hexToRgba(accentColor, 0.72);
  const deepTone = primaryColor;

  if (position === 'top') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 800 58"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '44px',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <polygon points="0,0 800,0 800,52 620,24 440,42 180,14 0,48" fill={deepTone} />
        <polygon points="0,0 440,0 440,42 180,14 0,48" fill={accentColor} opacity="0.82" />
        <polygon points="180,14 440,42 620,24 460,0" fill={lightTone} />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 58"
      preserveAspectRatio="none"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: '100%',
        height: '44px',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <polygon points="0,58 800,58 800,8 510,44 240,14 0,42" fill={deepTone} />
      <polygon points="240,14 510,44 800,58 140,58" fill={accentColor} opacity="0.86" />
      <polygon points="0,42 240,14 140,58 0,58" fill={lightTone} />
    </svg>
  );
}

/** Organic rounded corner blobs for Arch-style templates. */
export function ArchOrganicCornerBlobs({ color }: { color: string }) {
  return (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '280px',
          height: '220px',
          backgroundColor: color,
          borderBottomRightRadius: '200px',
          opacity: 0.72,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: '200px',
          height: '180px',
          backgroundColor: color,
          borderTopLeftRadius: '180px',
          opacity: 0.72,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
    </>
  );
}

/** Curved transition header cap for Arch sidebar rails. */
export function ArchSidebarCurve({
  railColor,
  accentColor,
}: {
  railColor: string;
  accentColor: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 36"
      preserveAspectRatio="none"
      style={{
        display: 'block',
        width: '100%',
        height: '28px',
        marginBottom: '-1px',
      }}
    >
      <path d="M0,4 Q130,36 260,4 L260,10 Q130,42 0,10 Z" fill={accentColor} />
      <path d="M0,10 Q130,42 260,10 L260,36 L0,36 Z" fill={railColor} />
    </svg>
  );
}

/** Teardrop corner wedge concentrically cradling the 120px circular portrait on Baxter templates. */
export function BaxterCornerWedges({
  accentColor,
}: {
  accentColor: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 184"
      preserveAspectRatio="xMidYMin meet"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '184px',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <path
        d="M 0,0 L 147,0 L 189.5,42.5 A 70,70 0 1,1 90.5,141.5 L 0,51 Z"
        fill={accentColor}
      />
    </svg>
  );
}
