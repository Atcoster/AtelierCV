import type { CVColorConfig, CVDesignConfig, MyTimeSlice } from '@/types';
import { isDarkHexColor } from '../core/color-utils';
import { buildMyTimeSegments, MyTimeDonutSvg } from './my-time-donut';

export function MyTimeSectionContent({
  slices,
  design,
  colors,
  isSidebar,
}: {
  slices: MyTimeSlice[];
  design: CVDesignConfig;
  colors: CVColorConfig;
  isSidebar: boolean;
}) {
  const validSlices = slices.filter((s) => s.percentage > 0 && s.label.trim().length > 0);
  if (validSlices.length === 0) return null;

  if (design.atsFriendlyMode) {
    return (
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '3px' }}>
        {validSlices.map((slice) => (
          <li key={slice.id} style={{ color: colors.body, fontVariantNumeric: 'tabular-nums lining-nums' }}>
            <strong style={{ color: colors.headings }}>{slice.label.trim()}</strong> — {slice.percentage}%
          </li>
        ))}
      </ul>
    );
  }

  const isDarkBg = isDarkHexColor(colors.background);
  const { segments, total } = buildMyTimeSegments(validSlices, colors, isDarkBg);
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';
  const chartSize = isSidebar ? 88 : 96;

  return (
    <div
      className={avoidBreak ? 'print-avoid-break' : undefined}
      style={{
        display: 'flex',
        flexDirection: isSidebar ? 'column' : 'row',
        alignItems: isSidebar ? 'stretch' : 'center',
        gap: isSidebar ? '8px' : '14px',
      }}
    >
      <MyTimeDonutSvg segments={segments} total={total} chartSize={chartSize} colors={colors} isDarkBg={isDarkBg} />
      <ul
        style={{
          margin: 0,
          padding: 0,
          listStyle: 'none',
          display: 'flex',
          flexDirection: 'column',
          gap: '3.5px',
          flex: 1,
          minWidth: 0,
        }}
      >
        {segments.map((seg, idx) => (
          <li
            key={seg.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              fontSize: `${Math.max(7.6, design.typography.fontSizePt * 0.84)}pt`,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0, color: colors.body }}>
              <span
                aria-hidden="true"
                style={{ width: '7px', height: '7px', borderRadius: '9999px', backgroundColor: seg.resolvedColor, flexShrink: 0 }}
              />
              <span style={{ color: colors.muted, fontVariantNumeric: 'tabular-nums lining-nums', fontSize: '7.2pt', flexShrink: 0 }}>
                {idx + 1}.
              </span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{seg.label.trim()}</span>
            </span>
            <span style={{ fontWeight: 600, color: colors.headings, fontVariantNumeric: 'tabular-nums lining-nums', flexShrink: 0 }}>
              {seg.percentage}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
