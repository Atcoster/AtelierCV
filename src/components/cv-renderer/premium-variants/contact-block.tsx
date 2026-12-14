import type * as React from 'react';
import type { CVColorConfig } from '@/types';
import type { IconBadgeShape } from '../cv-icons';
import { ContactStack, getInteractiveProps, PremiumSectionHeading } from '../premium-parts';
import type { PremiumHeadingStyleType, PremiumVariantContext } from './types';

export function getPersonalDetailsInteractiveProps(
  ctx: PremiumVariantContext,
  label = ctx.docLabels.micro.personalDetailsLabel,
) {
  return getInteractiveProps(
    'personalDetails',
    label,
    ctx.isPrint,
    ctx.onSelectSection,
    ctx.docLocale,
  );
}

export function PremiumWrappedSection({
  ctx,
  sectionKey,
  label,
  extraStyle,
  children,
}: {
  ctx: PremiumVariantContext;
  sectionKey: string;
  label: string;
  extraStyle?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const { design, isPrint, selectedSection, onSelectSection, docLocale, isInteractive } = ctx;
  const { layout, colors } = design;
  const manualBreak =
    layout.pageBreaks === 'manual' && layout.manualBreakBeforeSections.includes(sectionKey);
  const isSelected = !isPrint && selectedSection === sectionKey;

  return (
    <section
      {...getInteractiveProps(sectionKey, label, isPrint, onSelectSection, docLocale)}
      style={{
        pageBreakBefore: manualBreak ? 'always' : undefined,
        breakBefore: manualBreak ? 'page' : undefined,
        outline: isSelected ? `2px solid ${colors.accent}` : undefined,
        outlineOffset: isSelected ? '3px' : undefined,
        borderRadius: '3px',
        cursor: isInteractive ? 'pointer' : undefined,
        ...extraStyle,
      }}
    >
      {children}
    </section>
  );
}

export function PremiumContactBlock({
  ctx,
  headingStyleType,
  secColors,
  inverse = false,
  badgeShape,
  showFieldLabels,
  labelColor,
  spineDotColor,
  fontSizeFactor = 0.84,
  wrapInner,
}: {
  ctx: PremiumVariantContext;
  headingStyleType: PremiumHeadingStyleType;
  secColors: CVColorConfig;
  inverse?: boolean;
  badgeShape?: IconBadgeShape;
  showFieldLabels?: boolean;
  labelColor?: string;
  spineDotColor?: string;
  fontSizeFactor?: number;
  wrapInner?: (inner: React.ReactNode) => React.ReactNode;
}) {
  if (ctx.contacts.length === 0) return null;

  const inner = (
    <>
      <PremiumSectionHeading
        sectionKey="summary"
        title={ctx.contactTitle}
        styleType={headingStyleType}
        design={ctx.design}
        variant={ctx.variant}
        colors={secColors}
        visibility={ctx.visibility}
        inverse={inverse}
      />
      <ContactStack
        contacts={ctx.contacts}
        variant={ctx.variant}
        colors={secColors}
        isPrint={ctx.isPrint}
        isInteractive={ctx.isInteractive}
        inverse={inverse}
        badgeShape={badgeShape}
        showFieldLabels={showFieldLabels}
        labelColor={labelColor}
        spineDotColor={spineDotColor}
        fontSizePt={ctx.design.typography.fontSizePt * fontSizeFactor}
        locale={ctx.docLocale}
      />
    </>
  );

  return (
    <PremiumWrappedSection
      ctx={ctx}
      sectionKey="personalDetails"
      label={ctx.docLabels.micro.contactDetailsLabel}
    >
      {wrapInner ? wrapInner(inner) : inner}
    </PremiumWrappedSection>
  );
}
