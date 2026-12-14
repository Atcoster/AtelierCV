import { getInitials, getPhotoImageStyle, resolvePhotoSource } from '../renderer-utils';
import { ComposableBannerContactStrip, ComposableBannerSkills } from './composable-clone-banner-parts';
import { hexLuminance, mixHexWithWhite } from './composable-clone-icons';
import { getPersonalDetailsInteractiveProps, PremiumWrappedSection } from './contact-block';
import type { PremiumVariantContext } from './types';

function pickBannerTextColor(bgHex: string): '#FFFFFF' | '#181613' {
  return hexLuminance(bgHex) > 0.60 ? '#181613' : '#FFFFFF';
}

export function ComposableCloneHeader({
  ctx,
  showSummary,
  showSkills,
}: {
  ctx: PremiumVariantContext;
  showSummary: boolean;
  showSkills: boolean;
}) {
  const { profile, design, isInteractive, docLabels, headingFamily, firstPart, lastPart, headline, showPhoto, NameTag } = ctx;
  const { typography, colors, photoSettings } = design;
  const spec = design.cloneLayout;
  const bannerBg = colors.accent;
  const bannerInk = pickBannerTextColor(bannerBg);
  const barBg = colors.primary;
  const barInk = pickBannerTextColor(barBg);

  const usesDefaultAccent = !spec?.topBannerHex || bannerBg.toUpperCase() === spec.topBannerHex.toUpperCase();
  const stripBg = usesDefaultAccent && spec?.contactStripHex ? spec.contactStripHex : mixHexWithWhite(bannerBg, 0.16);
  const stripInk = pickBannerTextColor(stripBg);
  const frameBorderColor = usesDefaultAccent && spec?.photoFrameBorderHex
    ? spec.photoFrameBorderHex
    : bannerInk === '#FFFFFF'
      ? 'rgba(255,255,255,0.78)'
      : '#FFFFFF';

  const photoLeft = spec?.photoPosition === 'top-left';
  const showCornerAccent = spec?.photoCornerAccent !== false;
  const isCircle = photoSettings.frame === 'circle';
  const photoW = Math.min(188, Math.max(152, Math.round((photoSettings.sizePx || 124) * 1.42)));
  const { photoConfig } = profile.personalDetails;
  const photoSrc = resolvePhotoSource(photoConfig);

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          position: 'relative',
          backgroundColor: bannerBg,
          color: bannerInk,
          padding: `${Math.max(18, Math.round(ctx.marginTopPx * 0.64))}px ${ctx.marginRightPx}px 15px ${ctx.marginLeftPx}px`,
          display: 'flex',
          flexDirection: photoLeft ? 'row-reverse' : 'row',
          alignItems: 'stretch',
          gap: '20px',
          overflow: 'hidden',
        }}
      >
        {showPhoto && showCornerAccent && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              ...(photoLeft ? { left: 0 } : { right: 0 }),
              width: `${photoW + ctx.marginRightPx + 42}px`,
              backgroundColor: barBg,
              clipPath: photoLeft ? 'polygon(0 0, 86% 0, 0 100%)' : 'polygon(14% 0, 100% 0, 100% 100%)',
              pointerEvents: 'none',
            }}
          />
        )}

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative', zIndex: 1 }}>
          <header {...getPersonalDetailsInteractiveProps(ctx)} style={{ cursor: isInteractive ? 'pointer' : undefined }}>
            <NameTag
              style={{
                fontFamily: headingFamily,
                fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.78 * 10) / 10}pt`,
                textTransform: 'uppercase',
                color: bannerInk,
                margin: 0,
                lineHeight: 1.03,
                letterSpacing: '0.03em',
                overflowWrap: 'break-word',
              }}
            >
              <span style={{ fontWeight: 800 }}>{firstPart}</span>
              {lastPart && <span style={{ fontWeight: 300 }}> {lastPart}</span>}
            </NameTag>
            {headline && (
              <p
                style={{
                  margin: '4px 0 0 0',
                  fontSize: `${Math.max(7.5, typography.fontSizePt * 0.83)}pt`,
                  fontWeight: 400,
                  textTransform: 'uppercase',
                  letterSpacing: '0.16em',
                  color: bannerInk === '#FFFFFF' ? 'rgba(255,255,255,0.90)' : bannerInk,
                  lineHeight: 1.3,
                }}
              >
                {headline}
              </p>
            )}
          </header>

          {showSummary && profile.summary.trim() && (
            <PremiumWrappedSection ctx={ctx} sectionKey="summary" label={docLabels.micro.summarySectionLabel}>
              <p
                style={{
                  margin: 0,
                  fontSize: `${Math.max(7.4, typography.fontSizePt * 0.82)}pt`,
                  lineHeight: 1.38,
                  color: bannerInk === '#FFFFFF' ? 'rgba(255,255,255,0.92)' : bannerInk,
                  overflowWrap: 'break-word',
                }}
              >
                {profile.summary.trim()}
              </p>
            </PremiumWrappedSection>
          )}

          {showSkills && (
            <ComposableBannerSkills ctx={ctx} bannerInk={bannerInk} barBg={barBg} barInk={barInk} />
          )}
        </div>

        {showPhoto && (
          <div style={{ width: `${photoW}px`, flexShrink: 0, display: 'flex', alignItems: 'stretch', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
            <div
              {...getPersonalDetailsInteractiveProps(ctx)}
              style={{
                width: `${photoW}px`,
                minHeight: isCircle ? `${photoW}px` : '196px',
                height: isCircle ? `${photoW}px` : '100%',
                borderRadius: isCircle ? '9999px' : '1px',
                border: `5px solid ${frameBorderColor}`,
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.16)',
                overflow: 'hidden',
                backgroundColor: '#EEF1F5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isInteractive ? 'pointer' : undefined,
              }}
            >
              {photoSrc ? (
                <img src={photoSrc} alt={photoConfig.alt || docLabels.micro.portraitAlt.replace('{name}', ctx.fullName)} style={{ ...getPhotoImageStyle(photoSettings, photoConfig), objectFit: 'cover' }} />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <span style={{ fontFamily: headingFamily, fontSize: `${Math.round(photoW * 0.25)}px`, fontWeight: 700, letterSpacing: '0.06em', color: barBg, lineHeight: 1 }}>{getInitials(ctx.fullName)}</span>
                  <span aria-hidden="true" style={{ width: '32px', height: '3px', backgroundColor: bannerBg }} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {spec?.contactStripBelowBanner !== false && (
        <ComposableBannerContactStrip ctx={ctx} bannerBg={bannerBg} stripBg={stripBg} stripInk={stripInk} />
      )}
    </div>
  );
}
