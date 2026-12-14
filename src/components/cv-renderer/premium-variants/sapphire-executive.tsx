import { PremiumPortrait, SapphireExecutivePattern } from '../premium-decorations';
import { ContactStack, renderTitleForSection } from '../premium-parts';
import { contrastInkForBg, hexToRgba, isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList } from './column-list';
import { getPersonalDetailsInteractiveProps, PremiumWrappedSection } from './contact-block';
import type { PremiumVariantProps } from './types';

export function SapphireExecutiveVariant({ ctx }: PremiumVariantProps) {
  const { layout, typography, colors } = ctx.design;
  const { NameTag } = ctx;
  const darkBand = isDarkHexColor(colors.primary);
  const bandText = contrastInkForBg(colors.primary, '#FFFFFF', '#181613');
  const bandMuted = darkBand ? 'rgba(255,255,255,0.88)' : colors.secondary;
  const bandAccent = darkBand
    ? isDarkHexColor(colors.accent)
      ? '#F5C451'
      : colors.accent
    : colors.accent;

  const showTopSummaryCallout =
    ctx.mainKeys.includes('summary') &&
    ctx.design.sectionPlacementOverrides?.summary !== 'sidebar' &&
    Boolean(ctx.profile.summary.trim());
  const bodyMainKeys = showTopSummaryCallout
    ? ctx.mainKeys.filter((k) => k !== 'summary')
    : ctx.mainKeys;
  const hasSidebar = ctx.sidebarKeys.length > 0 || ctx.customSidebar.length > 0;

  const bandContactProps = {
    contacts: ctx.contacts,
    variant: ctx.variant,
    colors: { ...colors, body: bandMuted, accent: bandAccent },
    isPrint: ctx.isPrint,
    isInteractive: ctx.isInteractive,
    inverse: darkBand,
    locale: ctx.docLocale,
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <header
        {...getPersonalDetailsInteractiveProps(ctx)}
        style={{
          position: 'relative',
          backgroundColor: colors.primary,
          color: bandText,
          padding: `${Math.max(24, ctx.marginTopPx)}px ${Math.max(26, ctx.marginRightPx)}px 20px ${Math.max(26, ctx.marginLeftPx)}px`,
          borderBottom: `3.5px solid ${bandAccent}`,
          cursor: ctx.isInteractive ? 'pointer' : undefined,
        }}
      >
        {ctx.visibility.showDecorations && <SapphireExecutivePattern accentColor={bandAccent} />}

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, minWidth: 0 }}>
            {ctx.showPhoto && (
              <PremiumPortrait
                profile={ctx.profile}
                design={ctx.design}
                isPrint={ctx.isPrint}
                headingFamily={ctx.headingFamily}
                defaultSizePx={84}
                borderRadiusOverride="8px"
                innerBgColor={colors.primary}
                borderColorOverride={bandAccent}
                borderWidthOverride={2}
              />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <NameTag
                style={{
                  fontFamily: ctx.headingFamily,
                  fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.62 * 10) / 10}pt`,
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  color: bandText,
                  margin: 0,
                  lineHeight: 1.12,
                  overflowWrap: 'break-word',
                }}
              >
                {ctx.firstPart} {ctx.lastPart}
              </NameTag>
              {ctx.headline && (
                <p style={{ margin: '5px 0 0 0', fontSize: `${Math.max(8.5, typography.fontSizePt * 0.98)}pt`, color: bandAccent, fontWeight: 600, letterSpacing: '0.04em', lineHeight: 1.3 }}>
                  {ctx.headline}
                </p>
              )}
            </div>
          </div>

          {ctx.contacts.length > 0 && ctx.contacts.length <= 4 && (
            <div style={{ maxWidth: '38%', flexShrink: 0, minWidth: 0 }}>
              <ContactStack {...bandContactProps} fontSizePt={typography.fontSizePt * 0.82} />
            </div>
          )}
        </div>

        {ctx.contacts.length > 4 && (
          <div style={{ position: 'relative', zIndex: 1, marginTop: '14px', paddingTop: '10px', borderTop: `1px solid ${hexToRgba(bandAccent, 0.35)}` }}>
            <ContactStack {...bandContactProps} horizontal fontSizePt={typography.fontSizePt * 0.83} />
          </div>
        )}
      </header>

      {showTopSummaryCallout && (
        <PremiumWrappedSection ctx={ctx} sectionKey="summary" label={ctx.docLabels.micro.summarySectionLabel}>
          <div
            style={{
              backgroundColor: colors.surface,
              borderBottom: `1px solid ${colors.borders}`,
              padding: `13px ${Math.max(26, ctx.marginRightPx)}px 13px ${Math.max(26, ctx.marginLeftPx)}px`,
            }}
          >
            <div style={{ borderLeft: `3.5px solid ${colors.accent}`, paddingLeft: '12px' }}>
              <div
                style={{
                  fontFamily: ctx.headingFamily,
                  fontSize: `${Math.max(7.6, typography.fontSizePt * 0.8)}pt`,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  color: colors.primary,
                  marginBottom: '3px',
                }}
              >
                {renderTitleForSection('summary', ctx.docLocale)}
              </div>
              <p style={{ margin: 0, color: colors.body, lineHeight: typography.lineHeight, overflowWrap: 'break-word' }}>
                {ctx.profile.summary.trim()}
              </p>
            </div>
          </div>
        </PremiumWrappedSection>
      )}

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: hasSidebar ? `${ctx.mainPercent}fr ${ctx.sidebarPercent}fr` : '1fr',
          gap: '22px',
          padding: `${Math.max(18, layout.sectionSpacingPx + 2)}px ${Math.max(26, ctx.marginRightPx)}px ${ctx.marginBottomPx}px ${Math.max(26, ctx.marginLeftPx)}px`,
          alignItems: 'stretch',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx}px`, minWidth: 0 }}>
          <PremiumColumnList ctx={ctx} keys={bodyMainKeys} customSections={ctx.customMain} headingStyleType="sapphire-tick" secColors={colors} isSidebar={false} />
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
            <PremiumColumnList ctx={ctx} keys={ctx.sidebarKeys} customSections={ctx.customSidebar} headingStyleType="sapphire-tick" secColors={colors} isSidebar />
          </aside>
        )}
      </div>
    </div>
  );
}
