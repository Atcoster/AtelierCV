import type { DetectedPhotoSlot, UniversalCloneSpec } from '@/types';
import { PremiumPortrait } from '../premium-decorations';
import type { PremiumVariantContext } from '../premium-variants/types';
import { isSamePalette } from './color-helpers';

function mapFrameRadius(frame: DetectedPhotoSlot['frame']): string {
  if (frame === 'circle') return '9999px';
  if (frame === 'arch-bottom') return '0 0 9999px 9999px';
  if (frame === 'rounded') return '12px';
  return '0px';
}

/** Renders the cloned portrait slot with halo ring, soft shadow, arch-bottom styling, and Page-2 hiding. */
export function UniversalPortraitSlot({
  ctx,
  spec,
  slot,
  sizePx,
  minHeightAfterPx = 0,
  align = 'center',
  colIsDark = false,
  marginOffsetPx = 0,
}: {
  ctx: PremiumVariantContext;
  spec: UniversalCloneSpec;
  slot: DetectedPhotoSlot;
  sizePx: number;
  minHeightAfterPx?: number;
  align?: 'center' | 'flex-end';
  colIsDark?: boolean;
  marginOffsetPx?: number;
}) {
  const { colors } = ctx.design;
  const isArch = slot.frame === 'arch-bottom';
  const effectiveSizePx = isArch ? Math.max(118, sizePx) : sizePx;
  const samePalette = isSamePalette(colors, spec.palette);
  const haloColor = slot.haloHex ? (samePalette ? slot.haloHex : colors.accent) : undefined;
  const rawHaloPx =
    haloColor && slot.haloWidthPx > 0 ? Math.min(18, Math.max(2, Math.round(slot.haloWidthPx))) : 0;
  const useShadow =
    slot.ringStyle === 'shadow' ||
    (slot.ringStyle !== 'halo' && slot.ringStyle !== 'none' && rawHaloPx === 0 && slot.frame === 'circle' && !colIsDark);
  const haloPx = useShadow || slot.ringStyle === 'none' ? 0 : rawHaloPx;
  const frameRadius = mapFrameRadius(slot.frame);
  const borderWidth = useShadow ? Math.max(4, slot.borderWidthPx ?? 5) : (slot.borderWidthPx ?? 3);
  const borderColor = useShadow ? '#FFFFFF' : (slot.borderHex ?? '#FFFFFF');

  const portrait = (
    <PremiumPortrait
      profile={ctx.profile}
      design={{
        ...ctx.design,
        colors: isArch ? { ...colors, accent: colors.primary } : colors,
        photoSettings: {
          ...ctx.design.photoSettings,
          frame: slot.frame,
          sizePx: effectiveSizePx,
        },
      }}
      isPrint={ctx.isPrint}
      headingFamily={ctx.headingFamily}
      defaultSizePx={effectiveSizePx}
      borderRadiusOverride={frameRadius}
      innerBgColor={isArch ? '#E2E8F0' : '#F1F5F9'}
      borderColorOverride={borderColor}
      borderWidthOverride={borderWidth}
    />
  );

  const framedPortrait =
    haloPx > 0 ? (
      <div
        style={{
          display: 'inline-flex',
          padding: `${haloPx}px`,
          borderRadius: frameRadius,
          backgroundColor: haloColor,
          flexShrink: 0,
          alignSelf: 'flex-start',
        }}
      >
        {portrait}
      </div>
    ) : useShadow ? (
      <div
        style={{
          display: 'inline-flex',
          borderRadius: frameRadius,
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.14)',
          flexShrink: 0,
          alignSelf: 'flex-start',
        }}
      >
        {portrait}
      </div>
    ) : isArch ? (
      <div
        style={{
          display: 'inline-flex',
          borderRadius: frameRadius,
          border: '1px solid rgba(15, 23, 42, 0.10)',
          flexShrink: 0,
          alignSelf: 'flex-start',
          overflow: 'hidden',
        }}
      >
        {portrait}
      </div>
    ) : (
      portrait
    );

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: align,
        minHeight: minHeightAfterPx > 0 ? `${minHeightAfterPx}px` : undefined,
        marginLeft: marginOffsetPx > 0 ? `-${marginOffsetPx}px` : undefined,
        visibility: ctx.isContinuationPage ? 'hidden' : undefined,
        pointerEvents: ctx.isContinuationPage ? 'none' : undefined,
      }}
      aria-hidden={ctx.isContinuationPage || undefined}
    >
      {framedPortrait}
    </div>
  );
}
