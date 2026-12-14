import type * as React from 'react';
import type { CVColorConfig, CVDesignConfig, UniversalCloneSpec } from '@/types';
import { pickSectionGlyph } from '../core/icon-glyphs';
import { CVSectionIcon } from '../cv-icons';
import { hexToRgba, isDarkHexColor } from '../renderer-utils';
import { resolveReadableAccentText } from '../sheet-backdrop-utils';
import { pickContrastInk, pickPillColors } from './color-helpers';

export interface ZoneHeadingRenderArgs {
  sectionKey: string;
  title: string;
  design: CVDesignConfig;
  colors: CVColorConfig;
  paperBg: string;
  headingColorRole: UniversalCloneSpec['headingColorRole'];
  inverse: boolean;
  compact: boolean;
  sidebarHeadingAlign?: UniversalCloneSpec['sidebarHeadingAlign'];
  pillInk?: UniversalCloneSpec['pillInk'];
  showIcon: boolean;
  headingPt: number;
  baseTextStyle: React.CSSProperties;
}

const centerAlign = (a: ZoneHeadingRenderArgs) =>
  a.compact && a.sidebarHeadingAlign === 'center' ? 'center' : undefined;

export function PillZoneHeading(a: ZoneHeadingRenderArgs) {
  const rawBg = a.headingColorRole === 'primary' ? a.design.colors.primary : a.design.colors.accent;
  const { bg, ink } = pickPillColors(rawBg, a.pillInk);
  const justify = centerAlign(a);
  return (
    <div className="print-heading-keep" style={{ marginBottom: '9px', display: justify ? 'flex' : undefined, justifyContent: justify }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', borderRadius: '9999px', backgroundColor: bg, color: ink, padding: '4px 14px' }}>
        {a.showIcon && pickSectionGlyph(a.sectionKey, 11.5)}
        <h2 style={{ ...a.baseTextStyle, color: ink }}>{a.title}</h2>
      </div>
    </div>
  );
}

export function SolidBarZoneHeading(a: ZoneHeadingRenderArgs) {
  const barBg = a.inverse ? a.design.colors.accent : a.design.colors.primary;
  const barInk = pickContrastInk(barBg);
  return (
    <div
      className="print-heading-keep"
      style={{ display: 'flex', alignItems: 'center', justifyContent: centerAlign(a), gap: '7px', width: '100%', boxSizing: 'border-box', backgroundColor: barBg, color: barInk, padding: '5px 12px', borderRadius: '2px', marginBottom: '9px' }}
    >
      {a.showIcon && pickSectionGlyph(a.sectionKey, 11.5)}
      <h2 style={{ ...a.baseTextStyle, color: barInk }}>{a.title}</h2>
    </div>
  );
}

export function AccentTextUnderlineZoneHeading(a: ZoneHeadingRenderArgs) {
  const fallbackInk = a.inverse ? '#FFFFFF' : a.design.colors.primary;
  const accentInk = a.inverse ? '#FFFFFF' : resolveReadableAccentText(a.design.colors.accent, a.paperBg, fallbackInk);
  const textInk = a.headingColorRole === 'accent' ? accentInk : fallbackInk;
  return (
    <div className="print-heading-keep" style={{ display: 'flex', alignItems: 'center', justifyContent: centerAlign(a), gap: '7px', marginBottom: '9px', color: accentInk }}>
      {a.showIcon && pickSectionGlyph(a.sectionKey, 13)}
      <h2 style={{ ...a.baseTextStyle, display: 'inline-block', fontSize: `${Math.max(9.2, a.headingPt * 1.06)}pt`, fontWeight: 800, color: textInk, paddingBottom: '3px', borderBottom: `2px solid ${accentInk}` }}>
        {a.title}
      </h2>
    </div>
  );
}

export function CenteredCleanZoneHeading(a: ZoneHeadingRenderArgs) {
  const accentInk = a.inverse ? '#FFFFFF' : resolveReadableAccentText(a.design.colors.accent, a.paperBg, a.design.colors.primary);
  return (
    <div className="print-heading-keep" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '7px', marginBottom: '9px', color: accentInk }}>
      {a.showIcon && pickSectionGlyph(a.sectionKey, 12.5)}
      <h2 style={{ ...a.baseTextStyle, fontWeight: 800, color: accentInk }}>{a.title}</h2>
    </div>
  );
}

export function AccentUnderlineZoneHeading(a: ZoneHeadingRenderArgs) {
  const fallbackInk = a.inverse ? '#FFFFFF' : a.design.colors.primary;
  const textInk = a.headingColorRole === 'accent' ? resolveReadableAccentText(a.design.colors.accent, a.paperBg, fallbackInk) : fallbackInk;
  return (
    <div
      className="print-heading-keep"
      style={{ display: 'flex', alignItems: 'center', justifyContent: centerAlign(a), gap: '7px', paddingBottom: '4px', borderBottom: `1.5px solid ${a.inverse ? 'rgba(255,255,255,0.28)' : hexToRgba(textInk, 0.4)}`, marginBottom: '9px', color: textInk }}
    >
      {a.showIcon && pickSectionGlyph(a.sectionKey, 12.5)}
      <h2 style={{ ...a.baseTextStyle, fontWeight: 800, color: textInk }}>{a.title}</h2>
    </div>
  );
}

export function DashedDarkZoneHeading(a: ZoneHeadingRenderArgs) {
  const textInk = a.inverse ? '#FFFFFF' : a.colors.headings;
  return (
    <div
      className="print-heading-keep"
      style={{ display: 'flex', alignItems: 'center', justifyContent: centerAlign(a), gap: '8px', paddingBottom: '5px', borderBottom: a.inverse ? '1px dashed rgba(255,255,255,0.28)' : `1px dashed ${a.colors.dividers}`, marginBottom: '9px' }}
    >
      {a.showIcon && (
        <CVSectionIcon
          sectionKey={a.sectionKey}
          iconStyle="solid-accent"
          accentColor={a.design.colors.accent}
          tintColor={hexToRgba(a.design.colors.accent, 0.2)}
          inverse={a.inverse && isDarkHexColor(a.design.colors.accent)}
          size="md"
          shape="circle"
        />
      )}
      <h2 style={{ ...a.baseTextStyle, color: textInk }}>{a.title}</h2>
    </div>
  );
}
