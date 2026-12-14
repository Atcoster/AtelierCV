import type { UniversalCloneSpec } from '@/types';
import { CVContactIcon, inferContactIconType } from '../cv-icons';
import { PremiumWrappedSection } from '../premium-variants/contact-block';
import type { PremiumVariantContext } from '../premium-variants/types';
import { hexToRgba, isDarkHexColor } from '../renderer-utils';
import { buildEffectiveCloneVariant, pickContrastInk } from './color-helpers';
import { UniversalPortraitSlot } from './portrait-slot';
import { UniversalZoneHeader } from './zone-header';
import { InterlockingSkillsCard, InterlockingSummaryCard } from './zone-piece-cards';

/**
 * Renders the Page-1 upper interlocking band (name + arch portrait, summary stadium card,
 * stacked primary contact pills + warm accent skills card) above the lower 2-column split.
 */
export function UniversalInterlockingBand({
  ctx,
  spec,
  toPxX,
  toPxY,
  photoSizePx,
}: {
  ctx: PremiumVariantContext;
  spec: UniversalCloneSpec;
  toPxX: (vx: number) => number;
  toPxY: (vy: number) => number;
  photoSizePx: number;
}) {
  const { colors, typography } = ctx.design;
  const photo = spec.photoSlot;
  const photoLeft = photo ? photo.x + photo.w / 2 < 500 : false;
  const showRightPhoto = ctx.showPhoto && Boolean(photo) && !photoLeft;
  const showLeftPhoto = ctx.showPhoto && Boolean(photo) && photoLeft;
  const leftPad = Math.max(18, toPxX(spec.headerBox.x0));
  const rightPad = Math.max(18, toPxX(1000 - (spec.rightCol?.x1 ?? 960)));
  const effectiveVariant = buildEffectiveCloneVariant(ctx.variant, spec);
  const pillInk = pickContrastInk(colors.primary);
  const pillIsDark = isDarkHexColor(colors.primary);
  const dividerColor = pillIsDark ? 'rgba(255,255,255,0.28)' : hexToRgba(pillInk, 0.28);
  const archW = photo ? Math.round(Math.max(118, photoSizePx) * 0.88) + (photo.borderWidthPx ?? 3) * 2 + 12 : 0;

  return (
    <div
      style={{
        minHeight: `${Math.max(0, toPxY(spec.leftCol.yStart) - 6)}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '12px',
        paddingBottom: '10px',
        visibility: ctx.isContinuationPage ? 'hidden' : undefined,
        pointerEvents: ctx.isContinuationPage ? 'none' : undefined,
      }}
      aria-hidden={ctx.isContinuationPage || undefined}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            showRightPhoto && photo
              ? `minmax(0, 1fr) ${archW + rightPad}px`
              : showLeftPhoto && photo
                ? `${archW + leftPad}px minmax(0, 1fr)`
                : 'minmax(0, 68%)',
          gap: '14px',
          alignItems: 'start',
        }}
      >
        {showLeftPhoto && photo && (
          <div style={{ paddingTop: `${toPxY(photo.y)}px`, paddingLeft: `${leftPad}px` }}>
            <UniversalPortraitSlot ctx={ctx} spec={spec} slot={photo} sizePx={photoSizePx} />
          </div>
        )}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            paddingTop: `${toPxY(spec.headerBox.y0)}px`,
            paddingRight: showLeftPhoto ? `${rightPad}px` : undefined,
            minWidth: 0,
          }}
        >
          <div style={{ paddingLeft: showLeftPhoto ? undefined : `${leftPad}px` }}>
            <UniversalZoneHeader ctx={ctx} headerBox={spec.headerBox} surfaceBgHex={colors.background} />
          </div>
          <InterlockingSummaryCard ctx={ctx} padLeftPx={showLeftPhoto ? 16 : leftPad} />
        </div>
        {showRightPhoto && photo && (
          <div style={{ paddingTop: `${toPxY(photo.y)}px`, paddingRight: `${rightPad}px` }}>
            <UniversalPortraitSlot ctx={ctx} spec={spec} slot={photo} sizePx={photoSizePx} align="flex-end" />
          </div>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '40fr 60fr',
          gap: '14px',
          alignItems: 'center',
          paddingRight: `${rightPad}px`,
        }}
      >
        <div style={{ minWidth: 0 }}>
          {ctx.contacts.length > 0 && (
            <PremiumWrappedSection
              ctx={ctx}
              sectionKey="personalDetails"
              label={ctx.docLabels.micro.contactDetailsLabel}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {ctx.contacts.map((item) => (
                  <div
                    key={item.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: colors.primary,
                      color: pillInk,
                      borderRadius: '0 9999px 9999px 0',
                      padding: `5px 12px 5px ${leftPad}px`,
                      minHeight: '25px',
                      minWidth: 0,
                    }}
                  >
                    <CVContactIcon
                      type={inferContactIconType(item.key, item.label)}
                      iconStyle="minimal"
                      accentColor={pillInk}
                      tintColor="transparent"
                      inverse={pillIsDark}
                      size="sm"
                    />
                    <span aria-hidden="true" style={{ width: '1px', height: '13px', backgroundColor: dividerColor, flexShrink: 0 }} />
                    {item.href && !ctx.isInteractive && !ctx.isPrint ? (
                      <a href={item.href} style={{ color: 'inherit', textDecoration: 'none', fontSize: `${Math.max(7.4, typography.fontSizePt * 0.8)}pt`, lineHeight: 1.25, overflowWrap: 'anywhere', minWidth: 0 }}>
                        {item.label}
                      </a>
                    ) : (
                      <span style={{ fontSize: `${Math.max(7.4, typography.fontSizePt * 0.8)}pt`, lineHeight: 1.25, overflowWrap: 'anywhere', minWidth: 0 }}>
                        {item.label}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </PremiumWrappedSection>
          )}
        </div>
        <div style={{ minWidth: 0 }}>
          <InterlockingSkillsCard ctx={ctx} effectiveVariant={effectiveVariant} isSidebar={false} />
        </div>
      </div>
    </div>
  );
}
