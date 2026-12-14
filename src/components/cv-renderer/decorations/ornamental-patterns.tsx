import { hexToRgba } from '../renderer-utils';

/** Subtle repeating diamond SVG pattern overlay for Vital Teal headers. */
export function VitalTealPattern() {
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      style={{
        position: 'absolute',
        inset: 0,
        opacity: 0.08,
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <defs>
        <pattern id="vital-geo-pattern" width="24" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M0 12 L12 0 L24 12 L12 24 Z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#vital-geo-pattern)" />
    </svg>
  );
}

/** Architectural gilt frame and corner brackets for Obsidian headers. */
export function ObsidianGiltFrame({ accentColor }: { accentColor: string }) {
  const frameStroke = hexToRgba(accentColor, 0.52);
  const innerStroke = hexToRgba(accentColor, 0.24);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 180"
      preserveAspectRatio="none"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {/* Subtle double hairline border inset */}
      <rect
        x="14"
        y="12"
        width="772"
        height="156"
        fill="none"
        stroke={innerStroke}
        strokeWidth="1"
      />
      {/* Architectural gilt corner brackets */}
      <path d="M14 32 L14 12 L38 12" fill="none" stroke={frameStroke} strokeWidth="2" />
      <path d="M762 12 L786 12 L786 32" fill="none" stroke={frameStroke} strokeWidth="2" />
      <path d="M14 148 L14 168 L38 168" fill="none" stroke={frameStroke} strokeWidth="2" />
      <path d="M762 168 L786 168 L786 148" fill="none" stroke={frameStroke} strokeWidth="2" />
      {/* Subtle geometric diagonal accent lines on far right */}
      <line x1="690" y1="12" x2="786" y2="108" stroke={innerStroke} strokeWidth="0.9" />
      <line x1="726" y1="12" x2="786" y2="72" stroke={innerStroke} strokeWidth="0.9" />
    </svg>
  );
}

/** Fine-line botanical stem and diamond motif for Botanical Atelier layouts. */
export function BotanicalAtelierOrnament({ accentColor }: { accentColor: string }) {
  const stroke = hexToRgba(accentColor, 0.24);
  const fineStroke = hexToRgba(accentColor, 0.14);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 180"
      style={{
        position: 'absolute',
        bottom: '12px',
        right: '12px',
        width: '132px',
        height: '132px',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {/* Archival fine-line botanical stem + geometric diamond motif */}
      <path
        d="M150 164 C144 124 126 86 84 44"
        fill="none"
        stroke={stroke}
        strokeWidth="1.2"
      />
      <path
        d="M126 112 C110 108 98 96 92 80 C108 86 120 98 126 112 Z"
        fill="none"
        stroke={stroke}
        strokeWidth="1"
      />
      <path
        d="M138 138 C148 122 152 106 148 92 C136 102 132 120 138 138 Z"
        fill="none"
        stroke={stroke}
        strokeWidth="1"
      />
      <path
        d="M104 70 C90 66 78 58 70 46 C84 50 96 58 104 70 Z"
        fill="none"
        stroke={stroke}
        strokeWidth="1"
      />
      <rect
        x="118"
        y="12"
        width="48"
        height="48"
        transform="rotate(45 142 36)"
        fill="none"
        stroke={fineStroke}
        strokeWidth="0.9"
      />
    </svg>
  );
}

/** Diagonal pinstripe SVG overlay for Sapphire Executive templates. */
export function SapphireExecutivePattern({ accentColor }: { accentColor: string }) {
  const lineColor = hexToRgba(accentColor, 0.16);
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <defs>
        <pattern
          id="sapphire-exec-pinstripe"
          width="18"
          height="18"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <line x1="0" y1="0" x2="0" y2="18" stroke={lineColor} strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#sapphire-exec-pinstripe)" />
    </svg>
  );
}
