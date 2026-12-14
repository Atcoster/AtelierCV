import type { CVColorConfig, MyTimeSlice } from '@/types';
import { buildTonalPalette } from '../core/color-utils';

export interface MyTimeSegment extends MyTimeSlice {
  resolvedColor: string;
  dashArray: string;
  dashOffset: number;
}

const DONUT_RADIUS = 42;
const DONUT_STROKE_WIDTH = 14;

export function buildMyTimeSegments(
  validSlices: MyTimeSlice[],
  colors: CVColorConfig,
  isDarkBg: boolean,
): { segments: MyTimeSegment[]; total: number } {
  const tonalPalette = buildTonalPalette(
    colors.primary,
    colors.accent,
    isDarkBg,
    validSlices.length,
  );
  const total = Math.max(1, validSlices.reduce((acc, s) => acc + s.percentage, 0));
  const circumference = 2 * Math.PI * DONUT_RADIUS;
  let cumulativeOffset = 0;

  const segments = validSlices.map((slice, idx) => {
    const resolvedColor = slice.color?.trim() || tonalPalette[idx % tonalPalette.length]!;
    const arcLength = (slice.percentage / total) * circumference;
    const gap = validSlices.length > 1 ? Math.min(2.2, arcLength * 0.14) : 0;
    const dashLength = Math.max(0.6, arcLength - gap);
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += arcLength;
    return {
      ...slice,
      resolvedColor,
      dashArray: `${dashLength} ${Math.max(0, circumference - dashLength)}`,
      dashOffset,
    };
  });

  return { segments, total };
}

export function MyTimeDonutSvg({
  segments,
  total,
  chartSize,
  colors,
  isDarkBg,
}: {
  segments: MyTimeSegment[];
  total: number;
  chartSize: number;
  colors: CVColorConfig;
  isDarkBg: boolean;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
      <svg
        width={chartSize}
        height={chartSize}
        viewBox="0 0 120 120"
        role="img"
        aria-label={segments.map((s) => `${s.label} ${s.percentage}%`).join(', ')}
      >
        <circle
          cx={60}
          cy={60}
          r={DONUT_RADIUS}
          fill="none"
          stroke={isDarkBg ? 'rgba(255,255,255,0.14)' : colors.dividers}
          strokeWidth={DONUT_STROKE_WIDTH}
        />
        <g transform="rotate(-90 60 60)">
          {segments.map((seg) => (
            <circle
              key={seg.id}
              cx={60}
              cy={60}
              r={DONUT_RADIUS}
              fill="none"
              stroke={seg.resolvedColor}
              strokeWidth={DONUT_STROKE_WIDTH}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              strokeLinecap="butt"
            />
          ))}
        </g>
        <text
          x={60}
          y={64}
          textAnchor="middle"
          fill={colors.headings}
          fontSize="16"
          fontWeight="700"
          style={{ fontVariantNumeric: 'tabular-nums lining-nums' }}
        >
          {Math.round(total)}%
        </text>
      </svg>
    </div>
  );
}
