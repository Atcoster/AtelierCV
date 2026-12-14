import type * as React from 'react';
import type { ContentColumnBox, CVCustomSection, UniversalCloneSpec } from '@/types';
import type { UniversalZoneHeadingStyle } from '@/types/universal-clone';
import { PremiumCustomSectionBody, PremiumSectionBody, renderTitleForSection } from '../premium-parts';
import { PremiumWrappedSection } from '../premium-variants/contact-block';
import type { PremiumVariantContext } from '../premium-variants/types';
import { UniversalCapsuleTimelineSection } from './capsule-timeline';
import { buildEffectiveCloneVariant } from './color-helpers';
import { UniversalZoneContact } from './zone-contact';
import { UniversalZoneHeading } from './zone-headings';
import { BoxedLanguagesGrid, InterlockingSkillsCard, InterlockingSummaryCard } from './zone-piece-cards';

export interface UniversalZoneSectionsProps {
  ctx: PremiumVariantContext;
  spec: UniversalCloneSpec;
  col: ContentColumnBox;
  keys: string[];
  customSections: CVCustomSection[];
  isLeft: boolean;
  includeContact: boolean;
}

function resolveZoneHeadingStyle(
  spec: UniversalCloneSpec,
  col: ContentColumnBox,
  isSidebarCol: boolean,
  sectionKey: string,
): UniversalZoneHeadingStyle {
  if (sectionKey === 'summary' && spec.summaryHeadingStyle) return spec.summaryHeadingStyle;
  if (isSidebarCol && spec.sidebarHeadingStyle) return spec.sidebarHeadingStyle;
  if (!isSidebarCol && spec.mainHeadingStyle) return spec.mainHeadingStyle;
  if (col.isDark && spec.sidebarHeadingStyle) return spec.sidebarHeadingStyle;
  return spec.headingStyle;
}

/** Renders sections inside a traced column box with per-zone headings, capsules, cards, and dividers. */
export function UniversalZoneSections({
  ctx,
  spec,
  col,
  keys,
  customSections,
  isLeft,
  includeContact,
}: UniversalZoneSectionsProps) {
  const { colors, layout } = ctx.design;
  const secColors = col.isDark ? ctx.darkRailColors : colors;
  const paperBg = col.isDark ? colors.primary : colors.background;
  const isSidebarCol = spec.columns === 2 && (col.isDark || isLeft);
  const effectiveVariant = buildEffectiveCloneVariant(ctx.variant, spec);
  const showSidebarDivider = isSidebarCol && spec.sidebarDividerStyle !== 'none';
  const contactHeadingStyle = resolveZoneHeadingStyle(spec, col, isSidebarCol, 'contact');
  const lightDivColor = spec.sidebarDividerColorRole === 'primary' ? colors.primary : colors.dividers;
  const dividerBorder = col.isDark
    ? spec.sidebarDividerStyle === 'dashed'
      ? '1px dashed rgba(255,255,255,0.28)'
      : '1px solid rgba(255,255,255,0.2)'
    : `1.5px ${spec.sidebarDividerStyle === 'dashed' ? 'dashed' : 'solid'} ${lightDivColor}`;

  const renderStandardKey = (key: string) => {
    const headingStyle = resolveZoneHeadingStyle(spec, col, isSidebarCol, key);
    const title = renderTitleForSection(key, ctx.docLocale);

    if (spec.interlockingCards && !ctx.isContinuationPage) {
      if (key === 'summary') return <InterlockingSummaryCard ctx={ctx} />;
      if (key === 'skills') {
        return <InterlockingSkillsCard ctx={ctx} effectiveVariant={effectiveVariant} isSidebar={isSidebarCol} />;
      }
    }

    if (spec.timelineStyle === 'capsule-bar' && (key === 'workExperience' || key === 'education')) {
      return (
        <UniversalCapsuleTimelineSection
          ctx={ctx}
          spec={spec}
          sectionKey={key}
          col={col}
          headingStyle={headingStyle}
          headingColorRole={spec.headingColorRole}
          secColors={secColors}
          paperBg={paperBg}
          effectiveVariant={effectiveVariant}
          isSidebar={isSidebarCol}
        />
      );
    }

    const useBoxedLangs = key === 'languages' && spec.languageStyle === 'boxed-grid';
    const timelineMode =
      (key === 'workExperience' || key === 'education') && spec.timelineStyle === 'dots' ? 'dots' : 'none';

    return (
      <PremiumWrappedSection ctx={ctx} sectionKey={key} label={title}>
        <UniversalZoneHeading
          sectionKey={key}
          title={title}
          styleType={headingStyle}
          design={ctx.design}
          colors={secColors}
          paperBg={paperBg}
          headingColorRole={spec.headingColorRole}
          inverse={col.isDark}
          compact={isSidebarCol}
          sidebarHeadingAlign={spec.sidebarHeadingAlign}
          pillInk={spec.pillInk}
        />
        {useBoxedLangs ? (
          <BoxedLanguagesGrid ctx={ctx} col={col} secColors={secColors} />
        ) : (
          <PremiumSectionBody
            sectionKey={key}
            profile={ctx.profile}
            design={ctx.design}
            variant={effectiveVariant}
            colors={secColors}
            isSidebar={isSidebarCol}
            isPrint={ctx.isPrint}
            isInteractive={ctx.isInteractive}
            options={{ timelineMode }}
          />
        )}
      </PremiumWrappedSection>
    );
  };

  const wrapItem = (keyId: string, node: React.ReactNode, hasNext: boolean) =>
    showSidebarDivider && hasNext ? (
      <div key={keyId} style={{ paddingBottom: '11px', borderBottom: dividerBorder }}>
        {node}
      </div>
    ) : (
      <div key={keyId}>{node}</div>
    );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx + 2}px`, color: secColors.body, minWidth: 0 }}>
      {includeContact && (
        <UniversalZoneContact
          ctx={ctx}
          spec={spec}
          col={col}
          headingStyle={contactHeadingStyle}
          secColors={secColors}
          paperBg={paperBg}
        />
      )}
      {keys.map((key, idx) =>
        wrapItem(key, renderStandardKey(key), idx < keys.length - 1 || customSections.length > 0),
      )}
      {customSections.map((sec, idx) => {
        const headingStyle = resolveZoneHeadingStyle(spec, col, isSidebarCol, 'additionalSections');
        return wrapItem(
          `custom:${sec.id}`,
          <PremiumWrappedSection ctx={ctx} sectionKey={`custom:${sec.id}`} label={sec.title}>
            <UniversalZoneHeading
              sectionKey="additionalSections"
              title={sec.title}
              styleType={headingStyle}
              design={ctx.design}
              colors={secColors}
              paperBg={paperBg}
              headingColorRole={spec.headingColorRole}
              inverse={col.isDark}
              compact={isSidebarCol}
              sidebarHeadingAlign={spec.sidebarHeadingAlign}
              pillInk={spec.pillInk}
            />
            <PremiumCustomSectionBody section={sec} design={ctx.design} variant={effectiveVariant} colors={secColors} />
          </PremiumWrappedSection>,
          idx < customSections.length - 1,
        );
      })}
    </div>
  );
}
