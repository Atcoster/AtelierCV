import { PremiumPortrait } from '../premium-decorations';
import { getInteractiveProps } from '../premium-parts';
import { PremiumColumnList, PremiumCustomBlock, PremiumSectionBlock } from './column-list';
import { PremiumContactBlock, PremiumWrappedSection } from './contact-block';
import type { PremiumVariantProps } from './types';

export function IvoryEditorialVariant({ ctx }: PremiumVariantProps) {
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
    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr` }}>
      <aside
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: `${layout.sectionSpacingPx}px`,
          padding: `${marginTopPx}px 18px ${marginBottomPx}px ${marginLeftPx}px`,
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
              defaultSizePx={92}
              borderRadiusOverride="9999px"
              innerBgColor="#FFFFFF"
              borderWidthOverride={0}
            />
          </div>
        )}

        <PremiumContactBlock
          ctx={ctx}
          headingStyleType="ivory-rule"
          secColors={colors}
          showFieldLabels
          labelColor={colors.headings}
          fontSizeFactor={0.84}
        />

        <PremiumColumnList
          ctx={ctx}
          keys={sidebarKeys}
          customSections={customSidebar}
          headingStyleType="ivory-rule"
          secColors={colors}
          isSidebar
        />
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
          style={{ cursor: isInteractive ? 'pointer' : undefined }}
        >
          <NameTag
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.56 * 10) / 10}pt`,
              fontWeight: 600,
              letterSpacing: '0.03em',
              color: colors.headings,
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
                letterSpacing: '0.16em',
                color: colors.muted,
              }}
            >
              {headline}
            </p>
          )}
        </header>

        {mainKeys.map((key) =>
          key === 'summary' ? (
            <PremiumWrappedSection key="summary" ctx={ctx} sectionKey="summary" label={docLabels.micro.summarySectionLabel}>
              <p style={{ margin: 0, color: colors.body }}>{profile.summary.trim()}</p>
            </PremiumWrappedSection>
          ) : (
            <PremiumSectionBlock
              key={key}
              ctx={ctx}
              sectionKey={key}
              headingStyleType="ivory-rule"
              secColors={colors}
              isSidebar={false}
              renderOptions={{
                timelineMode: key === 'workExperience' ? 'dots' : 'none',
                dateBeforeRole: true,
                twoColumnRefs: true,
              }}
            />
          ),
        )}
        {customMain.map((sec) => (
          <PremiumCustomBlock
            key={`custom:${sec.id}`}
            ctx={ctx}
            section={sec}
            headingStyleType="ivory-rule"
            secColors={colors}
          />
        ))}
      </div>
    </div>
  );
}
