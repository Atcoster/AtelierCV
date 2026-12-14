import { VIEWBOX_H, VIEWBOX_W } from '@/lib/visual-clone/resample';
import type { PremiumVariantProps } from '../premium-variants/types';
import { UniversalBannerContactStrip } from './banner-contact-strip';
import { resolveHeaderBandBg } from './color-helpers';
import { UniversalInterlockingBand } from './interlocking-band';
import { UniversalPortraitSlot } from './portrait-slot';
import { UniversalZoneHeader } from './zone-header';
import { UniversalZoneSections } from './zone-sections';

/** Renders any CV layout reconstructed from local vector SVG shapes and XY-cut zone boxes. */
export function UniversalCloneVariant({ ctx }: PremiumVariantProps) {
  const { universalClone: spec, colors } = ctx.design;
  if (!spec) return null;

  const sheetW = Math.round((ctx.design.paperSize.widthMm || 210) * (96 / 25.4));
  const sheetH = Math.round((ctx.design.paperSize.heightMm || 297) * (96 / 25.4));
  const toPxX = (vx: number) => Math.round((vx / VIEWBOX_W) * sheetW);
  const toPxY = (vy: number) => Math.round((vy / VIEWBOX_H) * sheetH);

  const photo = spec.photoSlot;
  const photoLeft = photo ? photo.x + photo.w / 2 < VIEWBOX_W * 0.5 : false;
  const showLeftPhoto = ctx.showPhoto && Boolean(photo) && photoLeft;
  const showRightPhoto = ctx.showPhoto && Boolean(photo) && !photoLeft;
  const isInterlocking = spec.interlockingCards && spec.columns === 2;
  const isTopBanner = !isInterlocking && spec.headerBox.placement === 'top-full';
  const midX = spec.rightCol ? Math.round((spec.leftCol.x1 + spec.rightCol.x0) / 2) : VIEWBOX_W;
  const sidebarOnRight =
    spec.columns === 2 &&
    Boolean(spec.rightCol) &&
    ((spec.rightCol!.isDark && !spec.leftCol.isDark) ||
      spec.rightCol!.x1 - spec.rightCol!.x0 < spec.leftCol.x1 - spec.leftCol.x0 - 80);
  const bodyMainKeys = isInterlocking
    ? ctx.mainKeys.filter((k) => k !== 'summary' && k !== 'skills')
    : isTopBanner || spec.columns === 1
      ? ctx.mainKeys.filter((k) => k !== 'summary')
      : ctx.mainKeys;
  const bodySidebarKeys = isInterlocking
    ? ctx.sidebarKeys.filter((k) => k !== 'summary' && k !== 'skills')
    : ctx.sidebarKeys;
  const leftKeys =
    spec.columns === 1 ? [...bodySidebarKeys, ...bodyMainKeys] : sidebarOnRight ? bodyMainKeys : bodySidebarKeys;
  const rightKeys = sidebarOnRight ? bodySidebarKeys : bodyMainKeys;

  if (spec.columns === 1) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: `${toPxY(spec.headerBox.y0)}px ${toPxX(1000 - spec.leftCol.x1)}px ${ctx.marginBottomPx}px ${toPxX(spec.leftCol.x0)}px`, gap: '16px' }}>
        <UniversalZoneHeader ctx={ctx} headerBox={spec.headerBox} surfaceBgHex={spec.headerBox.isDark ? colors.primary : colors.background} includeBannerSummary />
        <UniversalZoneSections ctx={ctx} spec={spec} col={spec.leftCol} keys={leftKeys} customSections={[...ctx.customSidebar, ...ctx.customMain]} isLeft={false} includeContact={false} />
      </div>
    );
  }

  const headerBandBg = resolveHeaderBandBg(spec, colors);
  const photoSizePx = photo ? Math.max(76, Math.min(156, toPxX(photo.w))) : 96;
  const leftPhotoClearance = showLeftPhoto && photo ? Math.max(0, toPxY(spec.leftCol.yStart - photo.y) - 18) : 0;
  const leftPhotoMarginOffsetPx =
    showLeftPhoto && photo && photo.frame === 'circle' && photo.x < spec.leftCol.x0
      ? Math.min(18, Math.round(toPxX(spec.leftCol.x0 - photo.x)))
      : 0;
  const rightPhotoClearance =
    showRightPhoto && photo && spec.headerBox.placement !== 'main-top'
      ? Math.max(0, toPxY((spec.rightCol?.yStart ?? spec.leftCol.yStart) - photo.y) - 18)
      : 0;
  const bannerCols = showRightPhoto && photo
    ? `minmax(0, 1fr) ${toPxX(photo.w + 36)}px`
    : showLeftPhoto && photo
      ? `${toPxX(photo.w + 36)}px minmax(0, 1fr)`
      : '1fr';

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {isInterlocking && (
        <UniversalInterlockingBand ctx={ctx} spec={spec} toPxX={toPxX} toPxY={toPxY} photoSizePx={photoSizePx} />
      )}

      {isTopBanner && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: `${toPxY(spec.leftCol.yStart - 12)}px`,
            boxSizing: 'border-box',
            visibility: ctx.isContinuationPage ? 'hidden' : undefined,
            pointerEvents: ctx.isContinuationPage ? 'none' : undefined,
          }}
          aria-hidden={ctx.isContinuationPage || undefined}
        >
          <div style={{ display: 'grid', gridTemplateColumns: bannerCols, gap: '16px', alignItems: 'center', padding: `${toPxY(spec.headerBox.y0)}px ${showRightPhoto ? '28px' : `${toPxX(VIEWBOX_W - spec.headerBox.x1)}px`} 14px ${showLeftPhoto ? '28px' : `${toPxX(spec.headerBox.x0)}px`}` }}>
            {showLeftPhoto && photo && <UniversalPortraitSlot ctx={ctx} spec={spec} slot={photo} sizePx={photoSizePx} colIsDark={spec.headerBox.isDark} />}
            <UniversalZoneHeader
              ctx={ctx}
              headerBox={spec.headerBox}
              surfaceBgHex={spec.headerBox.isDark ? colors.primary : colors.surface}
              includeBannerSummary
              showInlineContacts={spec.contactLayout !== 'banner-strip'}
            />
            {showRightPhoto && photo && <UniversalPortraitSlot ctx={ctx} spec={spec} slot={photo} sizePx={photoSizePx} colIsDark={spec.headerBox.isDark} />}
          </div>
          {spec.contactLayout === 'banner-strip' && <UniversalBannerContactStrip ctx={ctx} spec={spec} />}
        </div>
      )}

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `${(midX / VIEWBOX_W) * 100}% ${((VIEWBOX_W - midX) / VIEWBOX_W) * 100}%`, position: 'relative' }}>
        {spec.dividerX && (
          <div aria-hidden="true" style={{ position: 'absolute', top: '28px', bottom: '28px', left: `${(spec.dividerX / VIEWBOX_W) * 100}%`, width: '1px', backgroundColor: colors.dividers, pointerEvents: 'none' }} />
        )}

        <div
          style={{
            paddingTop: `${isInterlocking || isTopBanner ? 18 : toPxY(showLeftPhoto && photo ? photo.y : spec.headerBox.placement === 'sidebar-top' ? spec.headerBox.y0 : spec.leftCol.yStart)}px`,
            paddingBottom: `${ctx.marginBottomPx}px`,
            paddingLeft: `${toPxX(spec.leftCol.x0)}px`,
            paddingRight: `${Math.max(12, toPxX(midX - spec.leftCol.x1))}px`,
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            minWidth: 0,
          }}
        >
          {!isInterlocking && !isTopBanner && showLeftPhoto && photo && (
            <UniversalPortraitSlot
              ctx={ctx}
              spec={spec}
              slot={photo}
              sizePx={photoSizePx}
              minHeightAfterPx={leftPhotoClearance}
              colIsDark={spec.leftCol.isDark}
              marginOffsetPx={leftPhotoMarginOffsetPx}
            />
          )}
          {!isInterlocking && !isTopBanner && spec.headerBox.placement === 'sidebar-top' && (
            <div style={{ minHeight: `${Math.max(0, toPxY(spec.leftCol.yStart - spec.headerBox.y0) - 18)}px` }}>
              <UniversalZoneHeader ctx={ctx} headerBox={spec.headerBox} surfaceBgHex={spec.headerBox.isDark ? colors.primary : colors.surface} />
            </div>
          )}
          <UniversalZoneSections
            ctx={ctx}
            spec={spec}
            col={spec.leftCol}
            keys={leftKeys}
            customSections={sidebarOnRight ? ctx.customMain : ctx.customSidebar}
            isLeft={!sidebarOnRight}
            includeContact={!isInterlocking && !isTopBanner && !sidebarOnRight}
          />
        </div>

        <div
          style={{
            paddingTop: `${isInterlocking || isTopBanner ? 18 : toPxY(showRightPhoto && photo ? photo.y : spec.headerBox.placement === 'main-top' ? spec.headerBox.y0 : (spec.rightCol?.yStart ?? spec.leftCol.yStart))}px`,
            paddingBottom: `${ctx.marginBottomPx}px`,
            paddingLeft: `${Math.max(sidebarOnRight && spec.rightCol?.isDark ? 24 : 14, toPxX((spec.rightCol?.x0 ?? midX + 24) - midX))}px`,
            paddingRight: `${Math.max(16, toPxX(VIEWBOX_W - (spec.rightCol?.x1 ?? 960)))}px`,
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            minWidth: 0,
          }}
        >
          {!isInterlocking && !isTopBanner && showRightPhoto && photo && (
            <UniversalPortraitSlot ctx={ctx} spec={spec} slot={photo} sizePx={photoSizePx} minHeightAfterPx={rightPhotoClearance} align="flex-end" colIsDark={spec.rightCol?.isDark ?? spec.leftCol.isDark} />
          )}
          {!isInterlocking && !isTopBanner && spec.headerBox.placement === 'main-top' && (
            headerBandBg ? (
              <div
                style={{
                  backgroundColor: ctx.isContinuationPage ? 'transparent' : headerBandBg,
                  padding: '14px 20px',
                  borderRadius: '3px',
                  visibility: ctx.isContinuationPage ? 'hidden' : undefined,
                  pointerEvents: ctx.isContinuationPage ? 'none' : undefined,
                }}
                aria-hidden={ctx.isContinuationPage || undefined}
              >
                <UniversalZoneHeader ctx={ctx} headerBox={spec.headerBox} surfaceBgHex={headerBandBg} />
              </div>
            ) : (
              <UniversalZoneHeader ctx={ctx} headerBox={spec.headerBox} surfaceBgHex={spec.headerBox.isDark ? colors.primary : colors.surface} />
            )
          )}
          <UniversalZoneSections
            ctx={ctx}
            spec={spec}
            col={spec.rightCol ?? spec.leftCol}
            keys={rightKeys}
            customSections={sidebarOnRight ? ctx.customSidebar : ctx.customMain}
            isLeft={sidebarOnRight}
            includeContact={!isInterlocking && !isTopBanner && sidebarOnRight}
          />
        </div>
      </div>
    </div>
  );
}
