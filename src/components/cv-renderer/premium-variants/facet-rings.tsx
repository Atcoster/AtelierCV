import type * as React from 'react';
import { FacetGeometricBand, PremiumPortrait } from '../premium-decorations';
import { ContactStack, PremiumSectionBody, renderTitleForSection } from '../premium-parts';
import { hexToRgba } from '../renderer-utils';
import { resolveReadableAccentText } from '../sheet-backdrop-utils';
import { PremiumColumnList, PremiumCustomBlock } from './column-list';
import { getPersonalDetailsInteractiveProps, PremiumWrappedSection } from './contact-block';
import type { PremiumVariantProps } from './types';

export function FacetRingsVariant({ ctx }: PremiumVariantProps) {
  const { layout, typography, colors } = ctx.design;
  const { NameTag } = ctx;
  const leftMainSummary =
    ctx.mainKeys.includes('summary') && ctx.design.sectionPlacementOverrides?.summary !== 'main';
  const rightKeys = leftMainSummary ? ctx.mainKeys.filter((k) => k !== 'summary') : ctx.mainKeys;

  const sidebarHeadingStyle: React.CSSProperties = {
    fontFamily: ctx.headingFamily,
    fontSize: `${Math.round(typography.fontSizePt * 1.08 * 10) / 10}pt`,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    textAlign: 'center',
    color: colors.headings,
    paddingBottom: '5px',
    borderBottom: `1.5px solid ${hexToRgba(colors.accent, 0.55)}`,
    margin: '0 0 8px 0',
  };

  return (
    <div
      style={{
        flex: 1,
        position: 'relative',
        padding: `${ctx.visibility.showDecorations ? Math.max(54, ctx.marginTopPx) : ctx.marginTopPx}px ${ctx.marginRightPx}px ${
          ctx.visibility.showDecorations ? Math.max(54, ctx.marginBottomPx) : ctx.marginBottomPx
        }px ${ctx.marginLeftPx}px`,
      }}
    >
      {ctx.visibility.showDecorations && (
        <>
          <FacetGeometricBand position="top" primaryColor={colors.primary} accentColor={colors.accent} />
          <FacetGeometricBand position="bottom" primaryColor={colors.primary} accentColor={colors.accent} />
        </>
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'grid',
          gridTemplateColumns: `${ctx.sidebarPercent}fr ${ctx.mainPercent}fr`,
          gap: '22px',
        }}
      >
        <aside style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx}px`, minWidth: 0 }}>
          <div
            {...getPersonalDetailsInteractiveProps(ctx)}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', cursor: ctx.isInteractive ? 'pointer' : undefined }}
          >
            {ctx.showPhoto && (
              <div style={{ marginBottom: '10px' }}>
                <PremiumPortrait
                  profile={ctx.profile}
                  design={ctx.design}
                  isPrint={ctx.isPrint}
                  headingFamily={ctx.headingFamily}
                  defaultSizePx={104}
                  borderRadiusOverride="9999px"
                  outerRingColor={colors.accent}
                  innerBgColor={colors.surface}
                  borderColorOverride="#FFFFFF"
                  borderWidthOverride={4}
                />
              </div>
            )}
            <NameTag
              style={{
                fontFamily: ctx.headingFamily,
                fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.46 * 10) / 10}pt`,
                fontWeight: 400,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: colors.headings,
                margin: 0,
                lineHeight: 1.14,
              }}
            >
              <span>{ctx.firstPart}</span>{' '}
              {ctx.lastPart && <span style={{ fontWeight: 700 }}>{ctx.lastPart}</span>}
            </NameTag>
            {ctx.headline && (
              <p
                style={{
                  margin: '5px 0 0 0',
                  fontSize: `${Math.round(typography.fontSizePt * 0.96 * 10) / 10}pt`,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: resolveReadableAccentText(colors.accent, colors.background, colors.primary),
                  fontWeight: 600,
                }}
              >
                {ctx.headline}
              </p>
            )}
          </div>

          {leftMainSummary && (
            <PremiumWrappedSection ctx={ctx} sectionKey="summary" label={ctx.docLabels.micro.summarySectionLabel}>
              <p style={{ margin: 0, color: colors.body, textAlign: 'left' }}>{ctx.profile.summary.trim()}</p>
            </PremiumWrappedSection>
          )}

          {ctx.contacts.length > 0 && (
            <PremiumWrappedSection ctx={ctx} sectionKey="personalDetails" label={ctx.docLabels.micro.contactDetailsLabel}>
              <h2 className="print-heading-keep" style={sidebarHeadingStyle}>
                {ctx.contactTitle}
              </h2>
              <ContactStack
                contacts={ctx.contacts}
                variant={ctx.variant}
                colors={colors}
                isPrint={ctx.isPrint}
                isInteractive={ctx.isInteractive}
                badgeShape="leaf"
                fontSizePt={typography.fontSizePt * 0.86}
                locale={ctx.docLocale}
              />
            </PremiumWrappedSection>
          )}

          {ctx.sidebarKeys.map((key) => (
            <PremiumWrappedSection key={key} ctx={ctx} sectionKey={key} label={`${renderTitleForSection(key, ctx.docLocale)} section`}>
              <h2 className="print-heading-keep" style={sidebarHeadingStyle}>
                {renderTitleForSection(key, ctx.docLocale)}
              </h2>
              <PremiumSectionBody
                sectionKey={key}
                profile={ctx.profile}
                design={ctx.design}
                variant={ctx.variant}
                colors={colors}
                isSidebar
                isPrint={ctx.isPrint}
                isInteractive={ctx.isInteractive}
              />
            </PremiumWrappedSection>
          ))}
          {ctx.customSidebar.map((sec) => (
            <PremiumCustomBlock key={`custom:${sec.id}`} ctx={ctx} section={sec} headingStyleType="clean-line" secColors={colors} />
          ))}
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx}px`, minWidth: 0 }}>
          <PremiumColumnList
            ctx={ctx}
            keys={rightKeys}
            customSections={ctx.customMain}
            headingStyleType="facet-ribbon"
            secColors={colors}
            isSidebar={false}
            getOptions={(key) => ({ timelineMode: key === 'workExperience' || key === 'education' ? 'stacked-gutter' : 'none' })}
          />
        </div>
      </div>
    </div>
  );
}
