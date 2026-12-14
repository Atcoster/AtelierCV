import type * as React from 'react';
import type { CareerProfile, CVColorConfig, CVDesignConfig } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { getCvMicroLabels } from '../core/section-meta';

export interface CVSectionBlockProps {
  sectionKey: string;
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  isSidebar: boolean;
  isPrint: boolean;
  colorOverride?: CVColorConfig;
  onSelectSection?: (sectionKey: string) => void;
  selectedSection?: string | null;
}

export function buildSectionInteractiveProps({
  sectionKey,
  title,
  design,
  isPrint,
  onSelectSection,
}: {
  sectionKey: string;
  title: string;
  design: CVDesignConfig;
  isPrint: boolean;
  onSelectSection?: (sectionKey: string) => void;
}) {
  if (isPrint || !onSelectSection) return {};
  const micro = getCvMicroLabels(design.documentLocale ?? 'en');
  return {
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => onSelectSection(sectionKey),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectSection(sectionKey);
      }
    },
    'aria-label': micro.selectSectionAria.replace('{section}', title),
  };
}

export function buildSectionWrapperStyle({
  sectionKey,
  design,
  colors,
  isPrint,
  isInteractive,
  selectedSection,
}: {
  sectionKey: string;
  design: CVDesignConfig;
  colors: CVColorConfig;
  isPrint: boolean;
  isInteractive: boolean;
  selectedSection?: string | null;
}): React.CSSProperties {
  const { layout } = design;
  const manualBreak =
    layout.pageBreaks === 'manual' && layout.manualBreakBeforeSections.includes(sectionKey);
  const isSelected = !isPrint && selectedSection === sectionKey;
  return {
    pageBreakBefore: manualBreak ? 'always' : undefined,
    breakBefore: manualBreak ? 'page' : undefined,
    outline: isSelected ? `2px solid ${colors.accent}` : undefined,
    outlineOffset: isSelected ? '3px' : undefined,
    borderRadius: '3px',
    cursor: isInteractive ? 'pointer' : undefined,
  };
}

export function DateRightOrInline({
  dateText,
  design,
  variant,
  colors,
  isSidebar,
}: {
  dateText: string;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
}) {
  if (!dateText || (!isSidebar && variant.dateStyle === 'left-gutter-column')) return null;
  const monoFamily = resolveCvFontFamily(design.typography.monoFont);
  const dateSize = `${Math.max(7.6, design.typography.fontSizePt * 0.82)}pt`;
  return (
    <span
      style={{
        fontFamily: variant.dateStyle === 'right-aligned-mono' ? monoFamily : undefined,
        fontSize: dateSize,
        color: colors.muted,
        fontVariantNumeric: 'tabular-nums lining-nums',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        textAlign: 'right',
      }}
    >
      {dateText}
    </span>
  );
}
