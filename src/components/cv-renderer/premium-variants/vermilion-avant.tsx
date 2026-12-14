import { PremiumPortrait } from '../premium-decorations';
import { ContactStack, getInteractiveProps } from '../premium-parts';
import { PremiumColumnList } from './column-list';
import type { PremiumVariantProps } from './types';

export function VermilionAvantVariant({ ctx }: PremiumVariantProps) {
  const {
    profile,
    design,
    variant,
    isPrint,
    isInteractive,
    docLocale,
    docLabels,
    visibility,
    headingFamily,
    contacts,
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
  const hasSidebar = sidebarKeys.length > 0 || customSidebar.length > 0;

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        paddingLeft: visibility.showDecorations ? '9px' : undefined,
      }}
    >
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: `${Math.max(24, marginTopPx)}px ${Math.max(24, marginRightPx)}px ${marginBottomPx}px ${Math.max(24, marginLeftPx)}px`,
          gap: '16px',
        }}
      >
        <header
          {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '20px',
            cursor: isInteractive ? 'pointer' : undefined,
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            {headline && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span
                  aria-hidden="true"
                  style={{ width: '18px', height: '2px', backgroundColor: colors.accent, flexShrink: 0 }}
                />
                <span
                  style={{
                    fontSize: `${Math.max(7.8, typography.fontSizePt * 0.84)}pt`,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.18em',
                    color: colors.accent,
                  }}
                >
                  {headline}
                </span>
              </div>
            )}
            <NameTag
              style={{
                fontFamily: headingFamily,
                fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.92 * 10) / 10}pt`,
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: colors.headings,
                margin: 0,
                lineHeight: 0.98,
                overflowWrap: 'break-word',
              }}
            >
              <div>{firstPart}</div>
              {lastPart && <div style={{ color: colors.primary, fontWeight: 400 }}>{lastPart}</div>}
            </NameTag>
          </div>

          {showPhoto && (
            <PremiumPortrait
              profile={profile}
              design={design}
              isPrint={isPrint}
              headingFamily={headingFamily}
              defaultSizePx={90}
              borderRadiusOverride="2px"
              innerBgColor={colors.surface}
              borderColorOverride={colors.primary}
              borderWidthOverride={2}
            />
          )}
        </header>

        {contacts.length > 0 && (
          <div
            {...getInteractiveProps('personalDetails', docLabels.micro.contactDetailsLabel, isPrint, onSelectSection, docLocale)}
            style={{
              backgroundColor: colors.surface,
              borderTop: `2px solid ${colors.primary}`,
              borderBottom: `1px solid ${colors.borders}`,
              padding: '9px 14px',
              cursor: isInteractive ? 'pointer' : undefined,
            }}
          >
            <ContactStack
              contacts={contacts}
              variant={variant}
              colors={colors}
              isPrint={isPrint}
              isInteractive={isInteractive}
              horizontal
              fontSizePt={typography.fontSizePt * 0.84}
              locale={docLocale}
            />
          </div>
        )}

        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: hasSidebar ? `${mainPercent}fr ${sidebarPercent}fr` : '1fr',
            gap: '24px',
            alignItems: 'stretch',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx}px`, minWidth: 0 }}>
            <PremiumColumnList
              ctx={ctx}
              keys={mainKeys}
              customSections={customMain}
              headingStyleType="avant-editorial"
              secColors={colors}
              isSidebar={false}
            />
          </div>

          {hasSidebar && (
            <aside
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: `${layout.sectionSpacingPx}px`,
                paddingLeft: '18px',
                borderLeft: `1px solid ${colors.dividers}`,
                minWidth: 0,
              }}
            >
              <PremiumColumnList
                ctx={ctx}
                keys={sidebarKeys}
                customSections={customSidebar}
                headingStyleType="avant-editorial"
                secColors={colors}
                isSidebar
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
