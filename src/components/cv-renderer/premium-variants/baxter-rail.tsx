import { BaxterCornerWedges, PremiumPortrait } from '../premium-decorations';
import { resolveReadableAccentText } from '../core/contrast-utils';
import { isDarkHexColor } from '../renderer-utils';
import { PremiumColumnList, PremiumCustomBlock, PremiumSectionBlock } from './column-list';
import { getPersonalDetailsInteractiveProps, PremiumContactBlock } from './contact-block';
import type { PremiumVariantProps } from './types';

export function BaxterRailVariant({ ctx }: PremiumVariantProps) {
  const { layout, typography, colors } = ctx.design;
  const { NameTag } = ctx;
  const darkInverse = isDarkHexColor(colors.primary);
  const railColors = darkInverse ? ctx.darkRailColors : colors;
  const spineLine = darkInverse ? 'rgba(255,255,255,0.28)' : colors.dividers;
  const mainSpineColor = '#B8C0C7';
  const accentFrame = ctx.visibility.showDecorations ? `6px solid ${colors.accent}` : undefined;

  return (
    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${ctx.sidebarPercent}fr ${ctx.mainPercent}fr`, position: 'relative' }}>
      <aside style={{ position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', paddingBottom: `${ctx.marginBottomPx}px`, color: railColors.body, minWidth: 0 }}>
        {ctx.visibility.showDecorations && <BaxterCornerWedges accentColor={colors.accent} />}

        {ctx.showPhoto ? (
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'center', paddingTop: '32px', marginBottom: '34px' }}>
            <PremiumPortrait
              profile={ctx.profile}
              design={{
                ...ctx.design,
                photoSettings: {
                  ...ctx.design.photoSettings,
                  sizePx: Math.max(108, ctx.design.photoSettings.sizePx),
                },
              }}
              isPrint={ctx.isPrint}
              headingFamily={ctx.headingFamily}
              defaultSizePx={112}
              borderRadiusOverride="9999px"
              innerBgColor={colors.surface}
              borderColorOverride="#FFFFFF"
              borderWidthOverride={4}
            />
          </div>
        ) : (
          <div style={{ height: '32px' }} />
        )}

        <div style={{ position: 'relative', zIndex: 1, borderLeft: `1.5px solid ${spineLine}`, paddingLeft: '22px', paddingRight: '14px', marginLeft: '24px', display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx + 2}px`, flex: 1 }}>
          <PremiumContactBlock
            ctx={ctx}
            headingStyleType="baxter-pill"
            secColors={railColors}
            inverse={darkInverse}
            badgeShape="circle"
            spineDotColor={colors.accent}
            fontSizeFactor={0.83}
            wrapInner={(inner) => (
              <div style={{ paddingBottom: '12px', borderBottom: `1px dashed ${spineLine}` }}>{inner}</div>
            )}
          />

          {ctx.sidebarKeys.map((key, idx) => (
            <div key={key} style={{ paddingBottom: idx < ctx.sidebarKeys.length - 1 ? '12px' : undefined, borderBottom: idx < ctx.sidebarKeys.length - 1 ? `1px dashed ${spineLine}` : undefined }}>
              <PremiumSectionBlock
                ctx={ctx}
                sectionKey={key}
                headingStyleType="baxter-pill"
                secColors={railColors}
                isSidebar
                inverse={darkInverse}
                renderOptions={{ timelineMode: 'baxter-spine' }}
              />
            </div>
          ))}
          {ctx.customSidebar.map((sec) => (
            <PremiumCustomBlock key={`custom:${sec.id}`} ctx={ctx} section={sec} headingStyleType="baxter-pill" secColors={railColors} inverse={darkInverse} />
          ))}
        </div>
      </aside>

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', borderTop: accentFrame, borderRight: accentFrame, borderBottom: accentFrame, paddingTop: '30px', paddingBottom: `${ctx.marginBottomPx}px`, minWidth: 0 }}>
        <div
          {...getPersonalDetailsInteractiveProps(ctx)}
          style={{ backgroundColor: colors.surface, padding: '18px 24px', marginBottom: '22px', textAlign: 'center', cursor: ctx.isInteractive ? 'pointer' : undefined }}
        >
          <NameTag style={{ fontFamily: ctx.headingFamily, fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.62 * 10) / 10}pt`, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.03em', color: colors.headings, margin: 0, lineHeight: 1.08 }}>
            {ctx.firstPart}{' '}
            {ctx.lastPart && (
              <span
                style={{
                  color: resolveReadableAccentText(
                    colors.accent,
                    colors.surface,
                    colors.headings,
                  ),
                }}
              >
                {ctx.lastPart}
              </span>
            )}
          </NameTag>
          {ctx.headline && (
            <p style={{ margin: '5px 0 0 0', fontSize: `${Math.max(8, typography.fontSizePt * 0.88)}pt`, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.12em', color: colors.muted }}>
              {ctx.headline}
            </p>
          )}
        </div>

        <div style={{ marginLeft: '40px', paddingLeft: '22px', paddingRight: '24px', borderLeft: `1.5px solid ${mainSpineColor}`, display: 'flex', flexDirection: 'column', gap: `${layout.sectionSpacingPx + 2}px`, flex: 1 }}>
          <PremiumColumnList
            ctx={ctx}
            keys={ctx.mainKeys}
            customSections={ctx.customMain}
            headingStyleType="baxter-pill"
            secColors={colors}
            isSidebar={false}
            getOptions={(key) => ({ timelineMode: key === 'workExperience' ? 'baxter-spine' : 'none' })}
          />
        </div>
      </div>
    </div>
  );
}
