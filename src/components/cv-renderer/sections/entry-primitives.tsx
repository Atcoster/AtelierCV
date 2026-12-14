import type * as React from 'react';
import type { CVColorConfig, CVDesignConfig } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';

export function BulletList({
  items,
  design,
  variant,
  colors,
}: {
  items: string[];
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
}) {
  if (items.length === 0) return null;
  if (
    design.layout.premiumVariant === 'universal-clone' &&
    design.universalClone?.entryBodyStyle === 'prose'
  ) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', color: colors.body }}>
        {items.map((txt, i) => (
          <p
            key={i}
            style={{
              margin: 0,
              lineHeight: design.typography.lineHeight,
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
            }}
          >
            {txt}
          </p>
        ))}
      </div>
    );
  }
  const marker =
    variant.bulletStyle === 'dash'
      ? '–'
      : variant.bulletStyle === 'square'
        ? '▪'
        : variant.bulletStyle === 'chevron'
          ? '›'
          : variant.bulletStyle === 'check'
            ? '✓'
            : '•';

  return (
    <ul
      style={{
        margin: '4px 0 0 0',
        padding: 0,
        listStyle: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: '2.5px',
      }}
    >
      {items.map((bullet, idx) => (
        <li
          key={idx}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '6px',
            color: colors.body,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              color: colors.accent,
              fontWeight: 600,
              lineHeight: design.typography.lineHeight,
              width: '10px',
              display: 'inline-flex',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {marker}
          </span>
          <span
            style={{
              flex: 1,
              minWidth: 0,
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
            }}
          >
            {bullet}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function EntryRow({
  dateText,
  design,
  variant,
  colors,
  isSidebar,
  children,
}: {
  dateText?: string;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  children: React.ReactNode;
}) {
  const monoFamily = resolveCvFontFamily(design.typography.monoFont);
  const useLeftGutter =
    !isSidebar && variant.dateStyle === 'left-gutter-column' && Boolean(dateText);
  const avoidBreak = design.layout.pageBreaks === 'avoid-inside';

  return (
    <div
      className={avoidBreak ? 'print-avoid-break' : undefined}
      style={{
        display: useLeftGutter ? 'grid' : 'block',
        gridTemplateColumns: useLeftGutter ? '104px 1fr' : undefined,
        gap: useLeftGutter ? '10px' : undefined,
        paddingLeft: variant.timelineRail && !isSidebar ? '12px' : undefined,
        borderLeft:
          variant.timelineRail && !isSidebar
            ? `1.5px solid ${colors.dividers}`
            : undefined,
        position: 'relative',
      }}
    >
      {variant.timelineRail && !isSidebar && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '-4px',
            top: '5px',
            width: '6.5px',
            height: '6.5px',
            borderRadius: '9999px',
            backgroundColor: colors.accent,
          }}
        />
      )}
      {useLeftGutter && (
        <div
          style={{
            fontFamily: monoFamily,
            fontSize: `${Math.max(7.5, design.typography.fontSizePt * 0.8)}pt`,
            color: colors.muted,
            paddingTop: '1px',
            fontVariantNumeric: 'tabular-nums lining-nums',
            minWidth: 0,
          }}
        >
          {dateText}
        </div>
      )}
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}
