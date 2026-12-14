import type * as React from 'react';
import { PremiumPortrait } from '../premium-decorations';
import { getInteractiveProps } from '../premium-parts';
import { contrastInkForBg, isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList, PremiumCustomBlock, PremiumSectionBlock } from './column-list';
import { PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function BronzeCardsVariant({ ctx }: PremiumVariantProps) {
  const {
    profile,
    design,
    isPrint,
    isInteractive,
    docLocale,
    docLabels,
    headingFamily,
    firstPart,
    lastPart,
    headline,
    showPhoto,
    NameTag,
    sidebarPercent,
    mainPercent,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    mainKeys,
    sidebarKeys,
    customMain,
    customSidebar,
    darkRailColors,
    onSelectSection,
  } = ctx;
  const { layout, typography, colors } = design;
  const darkInverse = isDarkHexColor(colors.primary);
  const railColors = darkInverse ? darkRailColors : colors;
  const roleFg = contrastInkForBg(colors.accent, '#FFFFFF', '#181613');

  const wrapBronzeCard = (inner: React.ReactNode) => (
    <div
      style={{
        position: 'relative',
        zIndex: 1,
        backgroundColor: colors.primary,
        color: railColors.body,
        borderRadius: '10px',
        padding: '12px 14px',
      }}
    >
      {inner}
    </div>
  );

  return (
    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr` }}>
      <aside
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: `${layout.sectionSpacingPx}px`,
          padding: `${marginTopPx}px 16px ${marginBottomPx}px ${marginLeftPx}px`,
          color: railColors.body,
          minWidth: 0,
        }}
      >
        {showPhoto && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '4px' }}>
            <PremiumPortrait
              profile={profile}
              design={design}
              isPrint={isPrint}
              headingFamily={headingFamily}
              defaultSizePx={94}
              borderRadiusOverride="10px"
              innerBgColor={colors.surface}
              borderWidthOverride={0}
            />
          </div>
        )}

        {sidebarKeys.map((key) => (
          <PremiumSectionBlock
            key={key}
            ctx={ctx}
            sectionKey={key}
            headingStyleType="bronze-tab"
            secColors={railColors}
            isSidebar
            inverse={darkInverse}
          />
        ))}

        <PremiumContactBlock
          ctx={ctx}
          headingStyleType="bronze-tab"
          secColors={railColors}
          inverse={darkInverse}
          showFieldLabels
          labelColor={railColors.headings}
          fontSizeFactor={0.84}
        />

        {customSidebar.map((sec) => (
          <PremiumCustomBlock
            key={`custom:${sec.id}`}
            ctx={ctx}
            section={sec}
            headingStyleType="bronze-tab"
            secColors={railColors}
            inverse={darkInverse}
          />
        ))}
      </aside>

      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: `${layout.sectionSpacingPx}px`,
          padding: `${marginTopPx}px ${marginRightPx}px ${marginBottomPx}px 22px`,
          minWidth: 0,
        }}
      >
        <header
          {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
          style={{ position: 'relative', zIndex: 1, cursor: isInteractive ? 'pointer' : undefined }}
        >
          <NameTag
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.54 * 10) / 10}pt`,
              fontWeight: 700,
              textTransform: 'uppercase',
              color: colors.headings,
              margin: 0,
              lineHeight: 1.1,
            }}
          >
            {firstPart} {lastPart && <span style={{ fontWeight: 400 }}>{lastPart}</span>}
          </NameTag>
          {headline && (
            <div
              style={{
                marginTop: '6px',
                padding: '3px 12px',
                backgroundColor: colors.accent,
                color: roleFg,
                borderTopRightRadius: '10px',
                display: 'inline-block',
                minWidth: '58%',
                fontSize: `${Math.max(8, typography.fontSizePt * 0.88)}pt`,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              {headline}
            </div>
          )}
        </header>

        <PremiumColumnList
          ctx={ctx}
          keys={mainKeys}
          customSections={customMain}
          headingStyleType="bronze-tab"
          secColors={railColors}
          isSidebar={false}
          inverse={darkInverse}
          labelSuffix=" section"
          headingWrapperStyle={{ marginLeft: '-22px', marginBottom: '8px' }}
          wrapInner={wrapBronzeCard}
        />
      </div>
    </div>
  );
}
