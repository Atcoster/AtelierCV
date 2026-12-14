import { PremiumPortrait } from '../premium-decorations';
import { contrastInkForBg, isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList } from './column-list';
import { getPersonalDetailsInteractiveProps, PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function HorizonRibbonVariant({ ctx }: PremiumVariantProps) {
  const { layout, typography, colors } = ctx.design;
  const { NameTag } = ctx;
  const darkInverse = isDarkHexColor(colors.primary);
  const railColors = darkInverse ? ctx.darkRailColors : colors;
  const ribbonFg = contrastInkForBg(colors.accent, '#FFFFFF', '#181613');

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: `${ctx.mainPercent}fr ${ctx.sidebarPercent}fr`,
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: '26px', minWidth: 0 }}>
          <div
            {...getPersonalDetailsInteractiveProps(ctx)}
            style={{
              position: 'relative',
              minHeight: ctx.showPhoto ? '118px' : '82px',
              display: 'flex',
              alignItems: 'center',
              paddingTop: '14px',
              paddingBottom: '10px',
              cursor: ctx.isInteractive ? 'pointer' : undefined,
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: ctx.showPhoto ? '64px' : 0,
                right: 0,
                top: '50%',
                transform: 'translateY(-50%)',
                height: '62px',
                backgroundColor: colors.accent,
                zIndex: 0,
              }}
            />
            {ctx.showPhoto && (
              <div style={{ position: 'relative', zIndex: 1, marginLeft: `${ctx.marginLeftPx}px`, marginRight: '14px' }}>
                <PremiumPortrait
                  profile={ctx.profile}
                  design={ctx.design}
                  isPrint={ctx.isPrint}
                  headingFamily={ctx.headingFamily}
                  defaultSizePx={96}
                  borderRadiusOverride="9999px"
                  innerBgColor={colors.accent}
                  borderColorOverride={colors.primary}
                  borderWidthOverride={5}
                />
              </div>
            )}
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                paddingLeft: ctx.showPhoto ? '4px' : `${ctx.marginLeftPx}px`,
                paddingRight: '14px',
                flex: 1,
                minWidth: 0,
              }}
            >
              <NameTag
                style={{
                  fontFamily: ctx.headingFamily,
                  fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.38 * 10) / 10}pt`,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: ribbonFg,
                  margin: 0,
                  lineHeight: 1.1,
                }}
              >
                {ctx.firstPart} {ctx.lastPart}
              </NameTag>
              {ctx.headline && (
                <p style={{ margin: '2px 0 0 0', fontSize: `${Math.max(8, typography.fontSizePt * 0.9)}pt`, textTransform: 'uppercase', letterSpacing: '0.06em', color: ribbonFg, opacity: 0.92 }}>
                  {ctx.headline}
                </p>
              )}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: `${layout.sectionSpacingPx}px`,
              padding: `8px 18px ${ctx.marginBottomPx}px ${ctx.marginLeftPx}px`,
            }}
          >
            <PremiumColumnList
              ctx={ctx}
              keys={ctx.mainKeys}
              customSections={ctx.customMain}
              headingStyleType="horizon-bar"
              secColors={colors}
              isSidebar={false}
            />
          </div>
        </div>

        <aside
          style={{
            display: 'flex',
            flexDirection: 'column',
            padding: `0 ${ctx.marginRightPx}px ${ctx.marginBottomPx}px 18px`,
            color: railColors.body,
            minWidth: 0,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              marginLeft: '-18px',
              marginRight: `-${ctx.marginRightPx}px`,
              marginTop: ctx.showPhoto ? '34px' : '16px',
              height: '62px',
              backgroundColor: colors.accent,
              marginBottom: '18px',
            }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx}px` }}>
            <PremiumContactBlock
              ctx={ctx}
              headingStyleType="horizon-boxed"
              secColors={railColors}
              inverse={darkInverse}
              badgeShape="circle"
              fontSizeFactor={0.84}
            />
            <PremiumColumnList
              ctx={ctx}
              keys={ctx.sidebarKeys}
              customSections={ctx.customSidebar}
              headingStyleType="horizon-boxed"
              secColors={railColors}
              isSidebar
              inverse={darkInverse}
            />
          </div>
        </aside>
      </div>

      {ctx.visibility.showDecorations && (
        <div
          aria-hidden="true"
          style={{
            height: '12px',
            width: `${ctx.mainPercent}%`,
            backgroundColor: colors.accent,
            position: 'absolute',
            bottom: 0,
            left: 0,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}
    </div>
  );
}
