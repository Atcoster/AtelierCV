import { PremiumPortrait } from '../premium-decorations';
import { getInteractiveProps } from '../premium-parts';
import { resolveReadableAccentText } from '../sheet-backdrop-utils';
import { PremiumColumnList } from './column-list';
import { PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function ChampagneBandVariant({ ctx }: PremiumVariantProps) {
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
    onSelectSection,
  } = ctx;
  const { layout, typography, colors } = design;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div
        {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr`,
          alignItems: 'center',
          paddingTop: `${marginTopPx}px`,
          paddingBottom: '12px',
          cursor: isInteractive ? 'pointer' : undefined,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: '8px',
            height: '18px',
            backgroundColor: colors.borders,
            borderTop: `1px solid ${colors.dividers}`,
            zIndex: 0,
          }}
        />
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            justifyContent: 'center',
            padding: '0 14px',
          }}
        >
          {showPhoto && (
            <PremiumPortrait
              profile={profile}
              design={design}
              isPrint={isPrint}
              headingFamily={headingFamily}
              defaultSizePx={94}
              borderRadiusOverride="9999px"
              innerBgColor="#FFFFFF"
              borderColorOverride="#FFFFFF"
              borderWidthOverride={3}
            />
          )}
        </div>
        <div style={{ position: 'relative', zIndex: 1, padding: `0 ${marginRightPx}px 18px 22px` }}>
          <NameTag
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.56 * 10) / 10}pt`,
              fontWeight: 300,
              textTransform: 'uppercase',
              letterSpacing: '0.16em',
              color: colors.headings,
              margin: 0,
              lineHeight: 1.14,
            }}
          >
            <div>{firstPart}</div>
            {lastPart && (
              <div
                style={{
                  fontWeight: 700,
                  color: resolveReadableAccentText(colors.accent, colors.background, colors.primary),
                }}
              >
                {lastPart}
              </div>
            )}
          </NameTag>
          {headline && (
            <p
              style={{
                margin: '6px 0 0 0',
                fontSize: `${Math.max(8, typography.fontSizePt * 0.85)}pt`,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.18em',
                color: colors.muted,
              }}
            >
              {headline}
            </p>
          )}
        </div>
      </div>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr` }}>
        <aside
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
            padding: `10px 18px ${marginBottomPx}px ${marginLeftPx}px`,
            minWidth: 0,
          }}
        >
          <PremiumContactBlock
            ctx={ctx}
            headingStyleType="ivory-rule"
            secColors={colors}
            fontSizeFactor={0.84}
          />
          <PremiumColumnList
            ctx={ctx}
            keys={sidebarKeys}
            customSections={customSidebar}
            headingStyleType="ivory-rule"
            secColors={colors}
            isSidebar
            getOptions={() => ({ slashSkillCategories: true })}
          />
        </aside>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
            padding: `10px ${marginRightPx}px ${marginBottomPx}px 22px`,
            minWidth: 0,
          }}
        >
          <PremiumColumnList
            ctx={ctx}
            keys={mainKeys}
            customSections={customMain}
            headingStyleType="ivory-rule"
            secColors={colors}
            isSidebar={false}
          />
        </div>
      </div>
    </div>
  );
}
