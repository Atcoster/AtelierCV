import { PremiumPortrait } from '../premium-decorations';
import { getInteractiveProps } from '../premium-parts';
import { isDarkHexColor } from '../renderer-utils';
import { AureliaDiagonalVariant } from './aurelia-diagonal';
import { PremiumColumnList } from './column-list';
import { PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function AureliaSplitVariant({ ctx }: PremiumVariantProps) {
  const {
    profile,
    design,
    isPrint,
    isInteractive,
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
  const { layout, typography, colors, photoSettings } = design;

  if (layout.headerStyle === 'ribbon-accent') {
    return <AureliaDiagonalVariant ctx={ctx} />;
  }

  const darkInverse = isDarkHexColor(colors.primary);
  const railColors = darkInverse ? darkRailColors : colors;

  return (
    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr` }}>
      <aside
        style={{
          display: 'flex',
          flexDirection: 'column',
          paddingBottom: `${marginBottomPx}px`,
          color: railColors.body,
          minWidth: 0,
        }}
      >
        <div
          {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
          style={{
            cursor: isInteractive ? 'pointer' : undefined,
            position: 'relative',
            paddingTop: visibility.showDecorations ? (showPhoto ? '22px' : '24px') : `${marginTopPx}px`,
            paddingBottom: '12px',
            paddingLeft: '14px',
            paddingRight: '14px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          {visibility.showDecorations && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: showPhoto ? '82px' : '14px',
                backgroundColor: colors.accent,
                zIndex: 0,
              }}
            />
          )}
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '100%',
            }}
          >
            {showPhoto && (
              <div style={{ marginBottom: '10px' }}>
                <PremiumPortrait
                  profile={profile}
                  design={design}
                  isPrint={isPrint}
                  headingFamily={headingFamily}
                  defaultSizePx={96}
                  borderRadiusOverride={photoSettings.frame === 'circle' ? '9999px' : undefined}
                  innerBgColor={colors.primary}
                  borderColorOverride={colors.accent}
                  borderWidthOverride={4}
                />
              </div>
            )}
            <NameTag
              style={{
                fontFamily: headingFamily,
                fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.42 * 10) / 10}pt`,
                fontWeight: 700,
                color: darkInverse ? railColors.accent : colors.headings,
                margin: 0,
                lineHeight: 1.15,
              }}
            >
              {firstPart} {lastPart}
            </NameTag>
            {headline && (
              <p
                style={{
                  margin: '4px 0 0 0',
                  fontSize: `${Math.round(typography.fontSizePt * 1.02 * 10) / 10}pt`,
                  color: darkInverse ? '#FFFFFF' : colors.secondary,
                  fontWeight: 500,
                }}
              >
                {headline}
              </p>
            )}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
            padding: `8px 16px 0 ${marginLeftPx}px`,
          }}
        >
          <PremiumContactBlock
            ctx={ctx}
            headingStyleType="aurelia-circle"
            secColors={railColors}
            inverse={darkInverse}
            showFieldLabels
            labelColor={railColors.accent}
            fontSizeFactor={0.85}
          />
          <PremiumColumnList
            ctx={ctx}
            keys={sidebarKeys}
            customSections={customSidebar}
            headingStyleType="aurelia-circle"
            secColors={railColors}
            isSidebar
            inverse={darkInverse}
          />
        </div>
      </aside>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: `${layout.sectionSpacingPx}px`,
          padding: `${marginTopPx}px ${marginRightPx}px ${marginBottomPx}px 22px`,
          minWidth: 0,
        }}
      >
        <PremiumColumnList
          ctx={ctx}
          keys={mainKeys}
          customSections={customMain}
          headingStyleType="aurelia-circle"
          secColors={colors}
          isSidebar={false}
          getOptions={(key) => ({ timelineMode: key === 'workExperience' ? 'dots' : 'none' })}
        />
      </div>
    </div>
  );
}
