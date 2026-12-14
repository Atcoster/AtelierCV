import { ObsidianGiltFrame, PremiumMonogramBadge, PremiumPortrait } from '../premium-decorations';
import { ContactStack } from '../premium-parts';
import { contrastInkForBg, hexToRgba, isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList } from './column-list';
import { getPersonalDetailsInteractiveProps } from './contact-block';
import type { PremiumVariantProps } from './types';

export function ObsidianGiltVariant({ ctx }: PremiumVariantProps) {
  const { layout, typography, colors } = ctx.design;
  const { NameTag } = ctx;
  const darkMasthead = isDarkHexColor(colors.primary);
  const mastheadText = contrastInkForBg(colors.primary, '#FFFFFF', '#181613');
  const mastheadMuted = darkMasthead ? 'rgba(255,255,255,0.88)' : colors.secondary;
  const giltAccent = darkMasthead
    ? isDarkHexColor(colors.accent)
      ? '#E5C17B'
      : colors.accent
    : colors.accent;
  const hasSidebar = ctx.sidebarKeys.length > 0 || ctx.customSidebar.length > 0;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <header
        {...getPersonalDetailsInteractiveProps(ctx)}
        style={{
          position: 'relative',
          backgroundColor: colors.primary,
          color: mastheadText,
          padding: `${Math.max(26, ctx.marginTopPx)}px ${Math.max(28, ctx.marginRightPx)}px 22px ${Math.max(28, ctx.marginLeftPx)}px`,
          borderBottom: `2.5px solid ${giltAccent}`,
          cursor: ctx.isInteractive ? 'pointer' : undefined,
        }}
      >
        {ctx.visibility.showDecorations && <ObsidianGiltFrame accentColor={giltAccent} />}

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '20px' }}>
          {ctx.showPhoto ? (
            <PremiumPortrait
              profile={ctx.profile}
              design={ctx.design}
              isPrint={ctx.isPrint}
              headingFamily={ctx.headingFamily}
              defaultSizePx={86}
              borderRadiusOverride="4px"
              outerRingColor={hexToRgba(giltAccent, 0.25)}
              innerBgColor={colors.primary}
              borderColorOverride={giltAccent}
              borderWidthOverride={2}
            />
          ) : ctx.visibility.showDecorations ? (
            <PremiumMonogramBadge
              fullName={ctx.fullName}
              headingFamily={ctx.headingFamily}
              accentColor={giltAccent}
              textColor={mastheadText}
              bgColor={hexToRgba(giltAccent, 0.12)}
              sizePx={58}
            />
          ) : null}

          <div style={{ flex: 1, minWidth: 0 }}>
            <NameTag
              style={{
                fontFamily: ctx.headingFamily,
                fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.66 * 10) / 10}pt`,
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: mastheadText,
                margin: 0,
                lineHeight: 1.12,
                overflowWrap: 'break-word',
              }}
            >
              {ctx.firstPart}{' '}
              {ctx.lastPart && <span style={{ color: giltAccent, fontWeight: 700 }}>{ctx.lastPart}</span>}
            </NameTag>
            {ctx.headline && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                {ctx.visibility.showDecorations && (
                  <span aria-hidden="true" style={{ width: '24px', height: '1.5px', backgroundColor: giltAccent, flexShrink: 0 }} />
                )}
                <p
                  style={{
                    margin: 0,
                    fontSize: `${Math.max(8.4, typography.fontSizePt * 0.96)}pt`,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: mastheadMuted,
                    fontWeight: 500,
                  }}
                >
                  {ctx.headline}
                </p>
              </div>
            )}
          </div>
        </div>

        {ctx.contacts.length > 0 && (
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              marginTop: '16px',
              paddingTop: '11px',
              borderTop: `1px solid ${hexToRgba(giltAccent, 0.35)}`,
            }}
          >
            <ContactStack
              contacts={ctx.contacts}
              variant={ctx.variant}
              colors={{ ...colors, body: mastheadMuted, accent: giltAccent }}
              isPrint={ctx.isPrint}
              isInteractive={ctx.isInteractive}
              inverse={darkMasthead}
              horizontal
              fontSizePt={typography.fontSizePt * 0.84}
              locale={ctx.docLocale}
            />
          </div>
        )}
      </header>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: hasSidebar ? `${ctx.mainPercent}fr ${ctx.sidebarPercent}fr` : '1fr',
          gap: '24px',
          padding: `${Math.max(22, layout.sectionSpacingPx + 6)}px ${Math.max(28, ctx.marginRightPx)}px ${ctx.marginBottomPx}px ${Math.max(28, ctx.marginLeftPx)}px`,
          alignItems: 'stretch',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx}px`, minWidth: 0 }}>
          <PremiumColumnList
            ctx={ctx}
            keys={ctx.mainKeys}
            customSections={ctx.customMain}
            headingStyleType="gilt-rule"
            secColors={colors}
            isSidebar={false}
            getOptions={(key) => ({ timelineMode: key === 'workExperience' ? 'dots' : 'none' })}
          />
        </div>

        {hasSidebar && (
          <aside
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: `${layout.sectionSpacingPx}px`,
              paddingLeft: '20px',
              borderLeft: `1px solid ${colors.dividers}`,
              minWidth: 0,
            }}
          >
            <PremiumColumnList
              ctx={ctx}
              keys={ctx.sidebarKeys}
              customSections={ctx.customSidebar}
              headingStyleType="gilt-rule"
              secColors={colors}
              isSidebar
            />
          </aside>
        )}
      </div>
    </div>
  );
}
