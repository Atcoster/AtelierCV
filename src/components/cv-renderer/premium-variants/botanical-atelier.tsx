import { BotanicalAtelierOrnament, PremiumPortrait } from '../premium-decorations';
import { getInteractiveProps } from '../premium-parts';
import { resolveReadableAccentText } from '../sheet-backdrop-utils';
import { PremiumColumnList } from './column-list';
import { PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function BotanicalAtelierVariant({ ctx }: PremiumVariantProps) {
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
    onSelectSection,
  } = ctx;
  const { layout, typography, colors } = design;

  return (
    <div
      style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: `${mainPercent}fr ${sidebarPercent}fr`,
        position: 'relative',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: `${layout.sectionSpacingPx + 2}px`,
          padding: `${Math.max(26, marginTopPx)}px 24px ${marginBottomPx}px ${Math.max(26, marginLeftPx)}px`,
          minWidth: 0,
        }}
      >
        <header
          {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
          style={{
            borderTop: `3px double ${colors.primary}`,
            borderBottom: `1px solid ${colors.dividers}`,
            padding: '14px 0 14px 0',
            cursor: isInteractive ? 'pointer' : undefined,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {showPhoto && (
              <PremiumPortrait
                profile={profile}
                design={design}
                isPrint={isPrint}
                headingFamily={headingFamily}
                defaultSizePx={82}
                borderRadiusOverride="4px"
                innerBgColor={colors.surface}
                borderColorOverride={colors.borders}
                borderWidthOverride={1}
              />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <NameTag
                style={{
                  fontFamily: headingFamily,
                  fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.64 * 10) / 10}pt`,
                  fontWeight: 500,
                  letterSpacing: '0.03em',
                  color: colors.headings,
                  margin: 0,
                  lineHeight: 1.12,
                  overflowWrap: 'break-word',
                }}
              >
                {firstPart} {lastPart}
              </NameTag>
              {headline && (
                <p
                  style={{
                    margin: '5px 0 0 0',
                    fontSize: `${Math.max(8.4, typography.fontSizePt * 0.96)}pt`,
                    fontStyle: 'italic',
                    color: resolveReadableAccentText(colors.accent, colors.background, colors.primary),
                    fontWeight: 500,
                    lineHeight: 1.3,
                  }}
                >
                  {headline}
                </p>
              )}
            </div>
          </div>
        </header>

        <PremiumColumnList
          ctx={ctx}
          keys={mainKeys}
          customSections={customMain}
          headingStyleType="botanical-rule"
          secColors={colors}
          isSidebar={false}
        />
      </div>

      <aside
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: `${layout.sectionSpacingPx}px`,
          padding: `${Math.max(26, marginTopPx)}px ${Math.max(22, marginRightPx)}px ${Math.max(marginBottomPx, 40)}px 20px`,
          borderLeft: `1px solid ${colors.dividers}`,
          minWidth: 0,
        }}
      >
        {visibility.showDecorations && <BotanicalAtelierOrnament accentColor={colors.accent} />}

        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
            minWidth: 0,
          }}
        >
          <PremiumContactBlock
            ctx={ctx}
            headingStyleType="botanical-rule"
            secColors={colors}
            showFieldLabels
            labelColor={colors.primary}
            fontSizeFactor={0.84}
          />
          <PremiumColumnList
            ctx={ctx}
            keys={sidebarKeys}
            customSections={customSidebar}
            headingStyleType="botanical-rule"
            secColors={colors}
            isSidebar
          />
        </div>
      </aside>
    </div>
  );
}
