import type * as React from 'react';
import { getPresentLabel } from '@/lib/i18n/cv-labels';
import { CloneArrowBullet } from '../premium-clone-parts';
import { formatCvDate } from '../renderer-utils';
import type { PremiumSectionContext } from './types';

export interface TimelineEntryWrapperProps {
  ctx: PremiumSectionContext;
  startRaw: string;
  endRaw: string;
  isCurrent?: boolean;
  children: React.ReactNode;
}

/** Wraps a timeline item with the active template's gutter, dot, spine, or clone arrow chrome. */
export function TimelineEntryWrapper({
  ctx,
  startRaw,
  endRaw,
  isCurrent,
  children,
}: TimelineEntryWrapperProps) {
  const { timelineMode, isSidebar, avoidBreak, colors, monoFamily, docLocale, cloneArrow, arrowColor } = ctx;

  if (timelineMode === 'stacked-gutter' && !isSidebar) {
    const startYear = startRaw ? formatCvDate(startRaw, docLocale).slice(-4) : '';
    const endYear = isCurrent
      ? getPresentLabel(docLocale)
      : endRaw
        ? formatCvDate(endRaw, docLocale).slice(-4)
        : '';
    return (
      <div
        className={avoidBreak ? 'print-avoid-break' : undefined}
        style={{
          display: 'grid',
          gridTemplateColumns: '48px 1fr',
          gap: '10px',
          paddingLeft: '14px',
          borderLeft: `1.5px solid ${colors.headings}`,
          position: 'relative',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '-4.5px',
            top: '3px',
            width: '7.5px',
            height: '7.5px',
            borderRadius: '9999px',
            backgroundColor: colors.headings,
          }}
        />
        <div
          style={{
            fontFamily: monoFamily,
            fontSize: '7.5pt',
            color: colors.headings,
            fontWeight: 600,
            lineHeight: 1.25,
            fontVariantNumeric: 'tabular-nums lining-nums',
          }}
        >
          <div>{startYear}</div>
          {endYear && <div style={{ color: colors.muted }}>{endYear}</div>}
        </div>
        <div style={{ minWidth: 0 }}>{children}</div>
      </div>
    );
  }

  if (timelineMode === 'dots' && !isSidebar) {
    return (
      <div
        className={avoidBreak ? 'print-avoid-break' : undefined}
        style={{
          paddingLeft: '16px',
          borderLeft: `1.5px solid ${colors.dividers}`,
          position: 'relative',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '-5px',
            top: '3px',
            width: '8.5px',
            height: '8.5px',
            borderRadius: '9999px',
            backgroundColor: colors.accent,
          }}
        />
        {children}
      </div>
    );
  }

  if (timelineMode === 'baxter-spine') {
    return (
      <div
        className={avoidBreak ? 'print-avoid-break' : undefined}
        style={{ position: 'relative' }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '-22.75px',
            top: '4px',
            transform: 'translateX(-50%)',
            width: '6.5px',
            height: '6.5px',
            borderRadius: '9999px',
            backgroundColor: colors.accent,
          }}
        />
        {children}
      </div>
    );
  }

  if (cloneArrow) {
    return (
      <div
        className={avoidBreak ? 'print-avoid-break' : undefined}
        style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}
      >
        <CloneArrowBullet color={arrowColor} />
        <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      </div>
    );
  }

  return (
    <div className={avoidBreak ? 'print-avoid-break' : undefined}>
      {children}
    </div>
  );
}

/** Renders the rounded date pill badge used in pill-styled timeline entries. */
export function PremiumDatePill({
  dates,
  bg,
  fg,
  marginBottom,
}: {
  dates: string;
  bg?: string;
  fg?: string;
  marginBottom: string;
}) {
  if (!bg || !dates) return null;
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '1.5px 8px',
        borderRadius: '9999px',
        backgroundColor: bg,
        color: fg ?? '#111827',
        fontSize: '7.2pt',
        fontWeight: 700,
        marginBottom,
        fontVariantNumeric: 'tabular-nums lining-nums',
      }}
    >
      {dates}
    </span>
  );
}
