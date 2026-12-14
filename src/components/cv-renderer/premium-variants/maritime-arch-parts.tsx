import type { CVColorConfig, SkillItem } from '@/types';
import { CVContactIcon, inferContactIconType } from '../cv-icons';
import { renderTitleForSection } from '../premium-parts';
import {
  contrastInkForBg, getInitials, getPhotoFrameDimensions, getPhotoImageStyle,
  hexToRgba, isDarkHexColor, resolvePhotoSource,
} from '../renderer-utils';
import { proficiencyToLevel } from '../sections/skills-meters';
import { getPersonalDetailsInteractiveProps, PremiumWrappedSection } from './contact-block';
import type { PremiumVariantContext } from './types';

export function MaritimeSectionHeading({ title, headingFamily, fontSizePt, colors, inverse }: {
  title: string; headingFamily: string; fontSizePt: number; colors: CVColorConfig; inverse: boolean;
}) {
  return (
    <div className="print-heading-keep" style={{ borderBottom: `1px solid ${inverse ? 'rgba(255,255,255,0.28)' : colors.dividers}`, paddingBottom: '4px', marginBottom: '9px' }}>
      <h2 style={{ fontFamily: headingFamily, fontSize: `${Math.max(8.6, fontSizePt * 0.98)}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: inverse ? '#FFFFFF' : colors.primary, margin: 0 }}>
        {title}
      </h2>
    </div>
  );
}

export function MaritimeVerticalDatePill({ dates, accentColor }: { dates: string; accentColor: string }) {
  if (!dates) return null;
  const fg = contrastInkForBg(accentColor, '#FFFFFF', '#181613');
  return (
    <span style={{
      writingMode: 'vertical-rl', transform: 'rotate(180deg)', borderRadius: '9999px',
      backgroundColor: accentColor, color: fg, padding: '7px 3.5px', fontSize: '6.5pt',
      fontWeight: 700, lineHeight: 1, letterSpacing: '0.02em', whiteSpace: 'nowrap',
      fontVariantNumeric: 'tabular-nums lining-nums', display: 'inline-flex',
      alignItems: 'center', justifyContent: 'center', flexShrink: 0, alignSelf: 'flex-start',
    }}>
      {dates}
    </span>
  );
}

export function MaritimeHeaderZone({ ctx, showSummary, showPhilosophy }: {
  ctx: PremiumVariantContext; showSummary: boolean; showPhilosophy: boolean;
}) {
  const { profile, design, docLocale, docLabels, headingFamily, firstPart, lastPart, headline, showPhoto, NameTag } = ctx;
  const { typography, colors, photoSettings } = design;
  const { photoConfig } = profile.personalDetails;
  const archDim = getPhotoFrameDimensions('arch-bottom', Math.max(148, photoSettings.sizePx || 148));
  const archW = Math.round(archDim.width * 1.184);
  const archH = Math.round(archDim.height * 1.163);
  const borderW = photoSettings.borderWidthPx > 2 ? photoSettings.borderWidthPx : 6;
  const archOuterW = archW + borderW * 2;
  const archOuterH = archH + borderW;
  const photoSrc = resolvePhotoSource(photoConfig);
  const primaryInk = contrastInkForBg(colors.primary, '#FFFFFF', '#181613');
  const accentInk = contrastInkForBg(colors.accent, '#FFFFFF', '#181613');
  const rightClearance = showPhoto ? archOuterW + ctx.marginRightPx + 18 : ctx.marginRightPx;
  const hasSummaryBox = showSummary || showPhilosophy || showPhoto;
  const summaryText = profile.summary.trim();
  const quoteText = profile.lifePhilosophy?.quote?.trim() ?? '';

  return (
    <div style={{ position: 'relative', minHeight: showPhoto ? `${archOuterH + 6}px` : undefined }}>
      <header
        {...getPersonalDetailsInteractiveProps(ctx)}
        style={{ padding: `${Math.max(20, Math.round(ctx.marginTopPx * 0.72))}px ${rightClearance}px 12px ${ctx.marginLeftPx}px`, cursor: ctx.isInteractive ? 'pointer' : undefined }}
      >
        <NameTag style={{ fontFamily: headingFamily, fontSize: `${Math.round(typography.fontSizePt * typography.headingScale * 1.82 * 10) / 10}pt`, textTransform: 'uppercase', color: colors.primary, margin: 0, lineHeight: 1.03, letterSpacing: '0.02em', overflowWrap: 'break-word' }}>
          <span style={{ fontWeight: 800 }}>{firstPart}</span>
          {lastPart && <span style={{ fontWeight: 300 }}> {lastPart}</span>}
        </NameTag>
        {headline && (
          <div style={{ display: 'inline-block', marginTop: '7px', padding: '4px 16px', borderRadius: '9999px', backgroundColor: colors.accent, color: accentInk, fontSize: `${Math.max(7.6, typography.fontSizePt * 0.84)}pt`, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.16em', lineHeight: 1.25 }}>
            {headline}
          </div>
        )}
      </header>

      {hasSummaryBox && (
        <div style={{ marginLeft: `${ctx.marginLeftPx}px`, borderRadius: '64px 0 0 64px', backgroundColor: colors.primary, color: primaryInk, padding: `15px ${rightClearance}px 15px 28px`, minHeight: showPhoto ? '106px' : undefined, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '5px' }}>
          {showSummary && summaryText && (
            <PremiumWrappedSection ctx={ctx} sectionKey="summary" label={docLabels.micro.summarySectionLabel}>
              <p style={{ margin: 0, color: primaryInk, fontSize: `${Math.max(8, typography.fontSizePt * 0.92)}pt`, lineHeight: typography.lineHeight, overflowWrap: 'break-word' }}>{summaryText}</p>
            </PremiumWrappedSection>
          )}
          {showPhilosophy && quoteText && (
            <PremiumWrappedSection ctx={ctx} sectionKey="lifePhilosophy" label={renderTitleForSection('lifePhilosophy', docLocale)}>
              <p style={{ margin: 0, color: primaryInk, fontWeight: 700, fontStyle: 'italic', fontSize: `${Math.max(7.8, typography.fontSizePt * 0.88)}pt`, lineHeight: 1.35 }}>&ldquo;{quoteText}&rdquo;</p>
            </PremiumWrappedSection>
          )}
        </div>
      )}

      {showPhoto && (
        <div
          {...getPersonalDetailsInteractiveProps(ctx)}
          style={{
            position: 'absolute', top: 0, right: `${ctx.marginRightPx}px`, zIndex: 2,
            width: `${archW}px`, height: `${archH}px`,
            borderRadius: '0 0 9999px 9999px', border: `${borderW}px solid ${colors.background}`,
            borderTop: 'none', boxSizing: 'content-box', overflow: 'hidden', backgroundColor: '#EEF1F5',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: ctx.isInteractive ? 'pointer' : undefined,
          }}
        >
          {photoSrc ? (
            <img src={photoSrc} alt={photoConfig.alt || docLabels.micro.portraitAlt.replace('{name}', ctx.fullName)} style={{ ...getPhotoImageStyle(photoSettings, photoConfig), objectFit: 'cover' }} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <span style={{ fontFamily: headingFamily, fontSize: `${Math.round(archW * 0.27)}px`, fontWeight: 700, letterSpacing: '0.06em', color: colors.primary, lineHeight: 1 }}>{getInitials(ctx.fullName)}</span>
              <span aria-hidden="true" style={{ width: '28px', height: '3px', borderRadius: '9999px', backgroundColor: colors.accent }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MaritimeSkillsGrid({ skills, fontSizePt, primaryColor, textColor, showMeters }: {
  skills: SkillItem[]; fontSizePt: number; primaryColor: string; textColor: string; showMeters: boolean;
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '7px 14px' }}>
      {skills.map((sk) => {
        const pct = Math.min(92, Math.max(25, Math.round((proficiencyToLevel(sk.proficiency) / 5) * 100)));
        return (
          <div key={sk.id} data-cv-block="true" style={{ display: 'flex', flexDirection: 'column', gap: '3.5px', minWidth: 0 }}>
            <span style={{ fontSize: `${Math.max(7.5, fontSizePt * 0.84)}pt`, fontWeight: 500, color: textColor, overflowWrap: 'break-word', lineHeight: 1.2 }}>{sk.name}</span>
            {showMeters && (
              <div style={{ position: 'relative', height: '4px', width: '100%', borderRadius: '9999px', backgroundColor: 'rgba(255,255,255,0.34)' }}>
                <div style={{ height: '100%', width: `${pct}%`, borderRadius: '9999px', backgroundColor: primaryColor }} />
                <span aria-hidden="true" style={{ position: 'absolute', left: `${pct}%`, top: '50%', transform: 'translate(-50%, -50%)', width: '8px', height: '8px', borderRadius: '9999px', backgroundColor: primaryColor, border: '1.5px solid #FFFFFF' }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function MaritimeMidBand({ ctx, showSkillsCard }: { ctx: PremiumVariantContext; showSkillsCard: boolean }) {
  const { profile, design, contacts, isPrint, isInteractive, visibility, docLocale, docLabels, headingFamily, sidebarPercent, mainPercent } = ctx;
  const { typography, colors } = design;
  const primaryInk = contrastInkForBg(colors.primary, '#FFFFFF', '#181613');
  const accentInk = contrastInkForBg(colors.accent, '#FFFFFF', '#181613');
  const dividerColor = isDarkHexColor(colors.primary) ? 'rgba(255,255,255,0.28)' : hexToRgba(primaryInk, 0.28);
  if (contacts.length === 0 && !showSkillsCard) return null;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: `${sidebarPercent}fr ${mainPercent}fr`, gap: '12px', alignItems: 'center', marginTop: '12px', marginBottom: '12px' }}>
      <div style={{ minWidth: 0, paddingLeft: `${ctx.marginLeftPx}px` }}>
        {contacts.length > 0 && (
          <PremiumWrappedSection ctx={ctx} sectionKey="personalDetails" label={docLabels.micro.contactDetailsLabel}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {contacts.map((item) => (
                <div key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: colors.primary, color: primaryInk, borderRadius: '9999px 0 0 9999px', padding: '5px 10px 5px 11px', minHeight: '26px', minWidth: 0 }}>
                  <CVContactIcon type={inferContactIconType(item.key, item.label)} iconStyle="minimal" accentColor={primaryInk} tintColor="transparent" inverse={isDarkHexColor(colors.primary)} size="sm" />
                  <span aria-hidden="true" style={{ width: '1px', height: '13px', backgroundColor: dividerColor, flexShrink: 0 }} />
                  {item.href && !isInteractive && !isPrint ? (
                    <a href={item.href} style={{ color: 'inherit', textDecoration: 'none', fontSize: `${Math.max(7.4, typography.fontSizePt * 0.8)}pt`, lineHeight: 1.25, overflowWrap: 'anywhere', minWidth: 0 }}>{item.label}</a>
                  ) : (
                    <span style={{ fontSize: `${Math.max(7.4, typography.fontSizePt * 0.8)}pt`, lineHeight: 1.25, overflowWrap: 'anywhere', minWidth: 0 }}>{item.label}</span>
                  )}
                </div>
              ))}
            </div>
          </PremiumWrappedSection>
        )}
      </div>
      <div style={{ minWidth: 0, paddingRight: `${ctx.marginRightPx}px` }}>
        {showSkillsCard && (
          <PremiumWrappedSection ctx={ctx} sectionKey="skills" label={renderTitleForSection('skills', docLocale)}>
            <div style={{ borderRadius: '0 64px 64px 0', backgroundColor: colors.accent, color: accentInk, padding: '13px 26px 15px 18px' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.42)', paddingBottom: '4px', marginBottom: '9px' }}>
                <h2 style={{ fontFamily: headingFamily, fontSize: `${Math.max(8.4, typography.fontSizePt * 0.96)}pt`, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: accentInk, margin: 0 }}>
                  {renderTitleForSection('skills', docLocale)}
                </h2>
              </div>
              <MaritimeSkillsGrid skills={profile.skills} fontSizePt={typography.fontSizePt} primaryColor={colors.primary} textColor={accentInk} showMeters={visibility.showSkillMeters} />
            </div>
          </PremiumWrappedSection>
        )}
      </div>
    </div>
  );
}
