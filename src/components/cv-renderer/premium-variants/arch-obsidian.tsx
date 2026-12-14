import { ArchOrganicCornerBlobs, ArchSidebarCurve, PremiumPortrait } from '../premium-decorations';
import { getInteractiveProps } from '../premium-parts';
import { contrastInkForBg, isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList } from './column-list';
import { PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function ArchObsidianVariant({ ctx }: PremiumVariantProps) {
  const {
    profile,
    design,
    isPrint,
    isInteractive,
    isContinuationPage,
    docLocale,
    docLabels,
    visibility,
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
  const rolePillFg = contrastInkForBg(colors.primary, '#FFFFFF', '#181613');

  return (
    <div
      style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr`,
        gap: '22px',
        padding: `0 ${marginRightPx}px 0 ${marginLeftPx}px`,
        position: 'relative',
      }}
    >
      {visibility.showDecorations && <ArchOrganicCornerBlobs color={colors.surface} />}

      <aside
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          paddingTop: `${marginTopPx}px`,
          minWidth: 0,
        }}
      >
        {showPhoto && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <PremiumPortrait
              profile={profile}
              design={design}
              isPrint={isPrint}
              headingFamily={headingFamily}
              defaultSizePx={98}
              borderRadiusOverride="9999px"
              innerBgColor={colors.surface}
              borderColorOverride={colors.accent}
              borderWidthOverride={3}
            />
          </div>
        )}

        {visibility.showDecorations && (
          <ArchSidebarCurve railColor={colors.primary} accentColor={colors.accent} />
        )}

        <div
          style={{
            flex: 1,
            backgroundColor: isContinuationPage ? 'transparent' : colors.primary,
            color: railColors.body,
            padding: `14px 16px ${marginBottomPx}px 16px`,
            borderTopLeftRadius: !visibility.showDecorations ? '10px' : undefined,
            borderTopRightRadius: !visibility.showDecorations ? '10px' : undefined,
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
          }}
        >
          <PremiumContactBlock
            ctx={ctx}
            headingStyleType="clean-line"
            secColors={railColors}
            inverse={darkInverse}
            showFieldLabels
            labelColor={railColors.headings}
            fontSizeFactor={0.84}
          />
          <PremiumColumnList
            ctx={ctx}
            keys={sidebarKeys}
            customSections={customSidebar}
            headingStyleType="clean-line"
            secColors={railColors}
            isSidebar
            inverse={darkInverse}
          />
        </div>
      </aside>

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: `${layout.sectionSpacingPx}px`,
          paddingTop: `${marginTopPx}px`,
          paddingBottom: `${marginBottomPx}px`,
          minWidth: 0,
        }}
      >
        <header
          {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
          style={{ cursor: isInteractive ? 'pointer' : undefined, marginBottom: '4px' }}
        >
          <NameTag
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.68 * 10) / 10}pt`,
              fontWeight: 700,
              textTransform: 'uppercase',
              color: colors.headings,
              margin: 0,
              lineHeight: 1.05,
            }}
          >
            <div>{firstPart}</div>
            {lastPart && <div style={{ fontWeight: 400 }}>{lastPart}</div>}
          </NameTag>
          {headline && (
            <div
              style={{
                display: 'inline-block',
                marginTop: '8px',
                padding: '4px 14px',
                backgroundColor: colors.primary,
                color: rolePillFg,
                fontSize: `${Math.max(8, typography.fontSizePt * 0.9)}pt`,
                fontWeight: 600,
                borderLeft: visibility.showDecorations ? `4px solid ${colors.accent}` : undefined,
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
          headingStyleType="clean-line"
          secColors={colors}
          isSidebar={false}
        />
      </div>
    </div>
  );
}
