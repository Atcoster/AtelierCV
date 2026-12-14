import { PremiumPortrait, VitalTealPattern } from '../premium-decorations';
import { getInteractiveProps } from '../premium-parts';
import { isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList } from './column-list';
import { PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function VitalTealVariant({ ctx }: PremiumVariantProps) {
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
  const { layout, typography, colors } = design;
  const darkInverse = isDarkHexColor(colors.primary);
  const railColors = darkInverse ? darkRailColors : colors;

  return (
    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr` }}>
      <aside
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: `${layout.sectionSpacingPx}px`,
          padding: `${marginTopPx}px 18px ${marginBottomPx}px ${marginLeftPx}px`,
          color: railColors.body,
          minWidth: 0,
        }}
      >
        {visibility.showDecorations && darkInverse && <VitalTealPattern />}

        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
          }}
        >
          {showPhoto && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <PremiumPortrait
                profile={profile}
                design={design}
                isPrint={isPrint}
                headingFamily={headingFamily}
                defaultSizePx={88}
                borderRadiusOverride="9999px"
                innerBgColor={colors.primary}
                borderColorOverride="#FFFFFF"
                borderWidthOverride={2.5}
              />
            </div>
          )}

          <PremiumContactBlock
            ctx={ctx}
            headingStyleType="teal-rule"
            secColors={railColors}
            inverse={darkInverse}
            fontSizeFactor={0.85}
          />

          <PremiumColumnList
            ctx={ctx}
            keys={sidebarKeys}
            customSections={customSidebar}
            headingStyleType="teal-rule"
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
        <header
          {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
          style={{ cursor: isInteractive ? 'pointer' : undefined, paddingBottom: '4px' }}
        >
          <NameTag
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.7 * 10) / 10}pt`,
              fontWeight: 400,
              letterSpacing: '0.01em',
              color: colors.primary,
              margin: 0,
              lineHeight: 1.1,
            }}
          >
            <span>{firstPart}</span>{' '}
            {lastPart && <span style={{ fontWeight: 800 }}>{lastPart}</span>}
          </NameTag>
          {headline && (
            <p
              style={{
                margin: '4px 0 0 0',
                fontSize: `${Math.round(typography.fontSizePt * 1.02 * 10) / 10}pt`,
                letterSpacing: '0.03em',
                color: colors.secondary,
                fontWeight: 500,
              }}
            >
              {headline}
            </p>
          )}
          <div
            aria-hidden="true"
            style={{
              width: '36px',
              height: '2.5px',
              borderRadius: '9999px',
              backgroundColor: colors.accent,
              marginTop: '7px',
            }}
          />
        </header>

        <PremiumColumnList
          ctx={ctx}
          keys={mainKeys}
          customSections={customMain}
          headingStyleType="teal-rule"
          secColors={colors}
          isSidebar={false}
          getOptions={() => ({ dateBeforeRole: true })}
        />
      </div>
    </div>
  );
}
