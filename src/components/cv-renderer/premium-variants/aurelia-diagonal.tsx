import type * as React from 'react';
import { CloneContactList } from '../premium-clone-parts';
import { PremiumPortrait } from '../premium-decorations';
import { PremiumSectionHeading, type PremiumSectionRenderOptions } from '../premium-parts';
import { isDarkHexColor } from '../renderer-utils';
import { PremiumCustomBlock, PremiumSectionBlock } from './column-list';
import { getPersonalDetailsInteractiveProps, PremiumWrappedSection } from './contact-block';
import type { PremiumVariantContext } from './types';

function renderDashedBlocks(
  blocks: Array<{ key: string; node: React.ReactNode }>,
  dividerColor: string,
  gapPx: number,
) {
  return blocks.map((block, idx) => (
    <div
      key={block.key}
      style={idx > 0 ? { borderTop: `1px dashed ${dividerColor}`, paddingTop: `${gapPx}px` } : undefined}
    >
      {block.node}
    </div>
  ));
}

export function AureliaDiagonalVariant({ ctx }: { ctx: PremiumVariantContext }) {
  const { layout, typography, colors, photoSettings } = ctx.design;
  const { NameTag } = ctx;
  const darkInverse = isDarkHexColor(colors.primary);
  const railColors = darkInverse ? ctx.darkRailColors : colors;
  const cloneOpts: PremiumSectionRenderOptions = { timelineMode: 'none', cloneArrowBullets: true };
  const sidebarDividerColor = darkInverse ? 'rgba(255,255,255,0.28)' : '#C8C8CE';
  const contactAccentColor = darkInverse && isDarkHexColor(colors.accent) ? '#FFFFFF' : colors.accent;
  const cloneSidePad = Math.max(18, Math.min(24, Math.round(ctx.marginLeftPx * 0.6)));
  const cloneMainPadTop = Math.max(24, Math.min(36, Math.round(ctx.marginTopPx * 0.85)));
  const cloneMainPadRight = Math.max(24, Math.min(36, Math.round(ctx.marginRightPx * 0.85)));
  const sideGap = Math.max(12, layout.sectionSpacingPx);
  const mainGap = Math.max(14, layout.sectionSpacingPx);

  const sidebarBlocks: Array<{ key: string; node: React.ReactNode }> = [];
  if (ctx.contacts.length > 0) {
    sidebarBlocks.push({
      key: 'personalDetails',
      node: (
        <PremiumWrappedSection ctx={ctx} sectionKey="personalDetails" label={ctx.docLabels.micro.contactDetailsLabel}>
          <PremiumSectionHeading
            sectionKey="summary"
            title={ctx.contactTitle}
            styleType="clone-dashed"
            design={ctx.design}
            variant={ctx.variant}
            colors={railColors}
            visibility={ctx.visibility}
            inverse={darkInverse}
          />
          <CloneContactList
            contacts={ctx.contacts}
            accentColor={contactAccentColor}
            textColor={darkInverse ? 'rgba(255,255,255,0.92)' : colors.body}
            isPrint={ctx.isPrint}
            isInteractive={ctx.isInteractive}
            showIcons={!ctx.design.atsFriendlyMode}
            fontSizePt={typography.fontSizePt * 0.88}
          />
        </PremiumWrappedSection>
      ),
    });
  }
  for (const key of ctx.sidebarKeys) {
    sidebarBlocks.push({
      key,
      node: (
        <PremiumSectionBlock
          ctx={ctx}
          sectionKey={key}
          headingStyleType="clone-dashed"
          secColors={railColors}
          isSidebar
          inverse={darkInverse}
          renderOptions={cloneOpts}
        />
      ),
    });
  }
  for (const sec of ctx.customSidebar) {
    sidebarBlocks.push({
      key: `custom:${sec.id}`,
      node: (
        <PremiumCustomBlock
          ctx={ctx}
          section={sec}
          headingStyleType="clone-dashed"
          secColors={railColors}
          inverse={darkInverse}
          cloneArrowBullets
        />
      ),
    });
  }

  const mainBlocks: Array<{ key: string; node: React.ReactNode }> = [
    ...ctx.mainKeys.map((key) => ({
      key,
      node: (
        <PremiumSectionBlock
          ctx={ctx}
          sectionKey={key}
          headingStyleType="clone-dashed"
          secColors={colors}
          isSidebar={false}
          renderOptions={cloneOpts}
        />
      ),
    })),
    ...ctx.customMain.map((sec) => ({
      key: `custom:${sec.id}`,
      node: <PremiumCustomBlock ctx={ctx} section={sec} headingStyleType="clone-dashed" secColors={colors} cloneArrowBullets />,
    })),
  ];

  return (
    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${ctx.sidebarPercent}fr ${ctx.mainPercent}fr` }}>
      <aside style={{ display: 'flex', flexDirection: 'column', paddingBottom: '0px', color: railColors.body, minWidth: 0 }}>
        <div
          {...getPersonalDetailsInteractiveProps(ctx)}
          style={{
            cursor: ctx.isInteractive ? 'pointer' : undefined,
            position: 'relative',
            paddingTop: ctx.visibility.showDecorations ? (ctx.showPhoto ? '24px' : '46px') : `${ctx.marginTopPx}px`,
            paddingBottom: '14px',
            paddingLeft: `${cloneSidePad}px`,
            paddingRight: `${cloneSidePad}px`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          {ctx.visibility.showDecorations && (
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: ctx.showPhoto ? '146px' : '40px', zIndex: 0, display: 'block', pointerEvents: 'none' }}
            >
              <polygon points="0,0 100,0 100,40 0,96" fill={colors.accent} />
            </svg>
          )}
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
            {ctx.showPhoto && (
              <PremiumPortrait
                profile={ctx.profile}
                design={ctx.design}
                isPrint={ctx.isPrint}
                headingFamily={ctx.headingFamily}
                defaultSizePx={108}
                borderRadiusOverride={photoSettings.frame === 'circle' ? '9999px' : '12px'}
                innerBgColor={colors.primary}
                borderColorOverride={colors.accent}
                borderWidthOverride={0}
              />
            )}
            <NameTag
              style={{
                fontFamily: ctx.headingFamily,
                fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.44 * 10) / 10}pt`,
                fontWeight: 800,
                color: darkInverse ? colors.accent : colors.headings,
                margin: ctx.showPhoto ? '12px 0 0 0' : 0,
                lineHeight: 1.15,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {ctx.firstPart} {ctx.lastPart}
            </NameTag>
            {ctx.headline && (
              <p style={{ margin: '3px 0 0 0', fontSize: `${Math.round(typography.fontSizePt * 1.02 * 10) / 10}pt`, color: darkInverse ? '#FFFFFF' : colors.secondary, fontWeight: 500 }}>
                {ctx.headline}
              </p>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: `${sideGap}px`, padding: `8px ${cloneSidePad}px 20px ${cloneSidePad}px` }}>
          {renderDashedBlocks(sidebarBlocks, sidebarDividerColor, sideGap)}
        </div>
        {ctx.visibility.showDecorations && (
          <div aria-hidden="true" style={{ marginTop: 'auto', height: '22px', width: '100%', backgroundColor: colors.accent, flexShrink: 0 }} />
        )}
      </aside>
      <div style={{ display: 'flex', flexDirection: 'column', gap: `${mainGap}px`, padding: `${cloneMainPadTop}px ${cloneMainPadRight}px ${ctx.marginBottomPx}px 28px`, minWidth: 0 }}>
        {renderDashedBlocks(mainBlocks, '#C8C8CE', mainGap)}
      </div>
    </div>
  );
}
