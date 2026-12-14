import { PremiumPortrait } from '../premium-decorations';
import { ContactStack, getInteractiveProps } from '../premium-parts';
import { contrastInkForBg, isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList } from './column-list';
import type { PremiumVariantProps } from './types';

export function CoralCapsuleVariant({ ctx }: PremiumVariantProps) {
  const {
    profile,
    design,
    variant,
    isPrint,
    isInteractive,
    isContinuationPage,
    docLocale,
    docLabels,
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
    darkRailColors,
    onSelectSection,
  } = ctx;
  const { layout, typography, colors } = design;
  const darkInverse = isDarkHexColor(colors.primary);
  const railColors = darkInverse ? darkRailColors : colors;
  const pillFg = contrastInkForBg(colors.primary, '#FFFFFF', '#181613');

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <header
        {...getInteractiveProps('personalDetails', docLabels.micro.personalDetailsLabel, isPrint, onSelectSection, docLocale)}
        style={{
          display: 'grid',
          gridTemplateColumns: showPhoto ? `${sidebarPercent}fr ${mainPercent}fr` : '1fr',
          alignItems: 'center',
          gap: '20px',
          cursor: isInteractive ? 'pointer' : undefined,
        }}
      >
        {showPhoto && (
          <div
            style={{
              backgroundColor: colors.primary,
              borderBottomRightRadius: '28px',
              padding: `${marginTopPx}px 18px 18px ${marginLeftPx}px`,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <PremiumPortrait
              profile={profile}
              design={design}
              isPrint={isPrint}
              headingFamily={headingFamily}
              defaultSizePx={96}
              borderRadiusOverride="9999px"
              innerBgColor="#FFFFFF"
              borderColorOverride="#FFFFFF"
              borderWidthOverride={3}
            />
          </div>
        )}

        <div
          style={{
            paddingTop: `${marginTopPx}px`,
            paddingRight: `${marginRightPx}px`,
            paddingLeft: showPhoto ? '4px' : `${marginLeftPx}px`,
          }}
        >
          <NameTag
            style={{
              fontFamily: headingFamily,
              fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.66 * 10) / 10}pt`,
              fontWeight: 400,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: colors.headings,
              margin: 0,
              lineHeight: 1.06,
            }}
          >
            <div>{firstPart}</div>
            {lastPart && <div style={{ fontWeight: 800, color: colors.primary }}>{lastPart}</div>}
          </NameTag>
          {headline && (
            <p
              style={{
                margin: '6px 0 0 0',
                fontSize: `${Math.max(8, typography.fontSizePt * 0.88)}pt`,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.18em',
                color: colors.secondary,
              }}
            >
              {headline}
            </p>
          )}
        </div>
      </header>

      {contacts.length > 0 && (
        <div
          {...getInteractiveProps('personalDetails', docLabels.micro.contactDetailsLabel, isPrint, onSelectSection, docLocale)}
          style={{
            margin: `0 ${marginRightPx}px 0 ${marginLeftPx}px`,
            padding: contacts.length > 3 ? '9px 20px' : '7px 20px',
            borderRadius: contacts.length > 3 ? '16px' : '9999px',
            backgroundColor: colors.primary,
            color: pillFg,
            cursor: isInteractive ? 'pointer' : undefined,
          }}
        >
          <ContactStack
            contacts={contacts}
            variant={variant}
            colors={{ ...colors, body: pillFg, accent: pillFg }}
            isPrint={isPrint}
            isInteractive={isInteractive}
            inverse={darkInverse}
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
          gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr`,
          gap: '20px',
        }}
      >
        <aside
          style={{
            backgroundColor: isContinuationPage ? 'transparent' : colors.primary,
            borderTopRightRadius: '24px',
            padding: `18px 18px ${marginBottomPx}px ${marginLeftPx}px`,
            color: railColors.body,
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
            minWidth: 0,
          }}
        >
          <PremiumColumnList
            ctx={ctx}
            keys={sidebarKeys}
            customSections={customSidebar}
            headingStyleType="clean-line"
            secColors={railColors}
            isSidebar
            inverse={darkInverse}
            getOptions={() => ({ capsuleLanguageTrack: true })}
          />
        </aside>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: `${layout.sectionSpacingPx}px`,
            padding: `14px ${marginRightPx}px ${marginBottomPx}px 0`,
            minWidth: 0,
          }}
        >
          <PremiumColumnList
            ctx={ctx}
            keys={mainKeys}
            customSections={customMain}
            headingStyleType="clean-line"
            secColors={colors}
            isSidebar={false}
            getOptions={() => ({ twoColumnRefs: true })}
          />
        </div>
      </div>
    </div>
  );
}
